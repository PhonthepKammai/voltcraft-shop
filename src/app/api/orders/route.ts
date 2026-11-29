import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { getCouponRedemptionsCollection, getOrdersCollection, type OrderDocument } from "@/lib/db";
import { applyDiscount, generateOrderNumber, hasAnyRole, isCrossSiteRequest, isDuplicateKeyError, OrderInputError, ORDER_VIEWER_ROLES, priceOrderItems, reserveCouponUse, reserveFlashStock, reserveProductStock, toOrderView, validateCoupon } from "@/lib/orders";
import { syncShipment } from "@/lib/shipments";
import type { WithId } from "mongodb";
import { MAX_CART_LINES, MAX_QUANTITY_PER_ITEM, ORDER_PAYMENT_METHODS } from "@/lib/orderTypes";

export const dynamic = "force-dynamic";

const text = (min: number, max: number) => z.string().trim().min(min).max(max);

// Unknown keys (for example a price or total sent by the browser) are dropped.
const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: text(1, 64),
        quantity: z.number().int().min(1).max(MAX_QUANTITY_PER_ITEM),
        addOnInstallation: z.boolean().default(false),
        addOnHaulAway: z.boolean().default(false),
      })
    )
    .min(1)
    .max(MAX_CART_LINES),
  shipping: z.object({
    fullName: text(2, 100),
    phone: z.string().trim().regex(/^[0-9+\-\s()]{9,20}$/),
    addressLine: text(5, 300),
    district: text(2, 100),
    province: text(2, 100),
    postalCode: z.string().trim().regex(/^\d{5}$/),
    note: z.string().trim().max(300).optional(),
  }),
  paymentMethod: z.enum(ORDER_PAYMENT_METHODS),
  idempotencyKey: z.string().trim().min(8).max(100).optional(),
  couponCode: z.string().trim().max(40).optional(),
});

const FIELD_MESSAGES: Record<string, string> = {
  fullName: "กรุณากรอกชื่อผู้รับ (อย่างน้อย 2 ตัวอักษร)",
  phone: "กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง",
  addressLine: "กรุณากรอกที่อยู่จัดส่ง",
  district: "กรุณากรอกเขต/อำเภอ",
  province: "กรุณากรอกจังหวัด",
  postalCode: "รหัสไปรษณีย์ต้องเป็นตัวเลข 5 หลัก",
  note: "หมายเหตุยาวเกินไป (ไม่เกิน 300 ตัวอักษร)",
  paymentMethod: "กรุณาเลือกวิธีชำระเงิน",
  items: "ตะกร้าสินค้าไม่ถูกต้อง หรือว่างเปล่า",
  quantity: `จำนวนสินค้าต้องอยู่ระหว่าง 1-${MAX_QUANTITY_PER_ITEM} ชิ้น`,
};

function validationMessage(error: z.ZodError) {
  for (const issue of error.issues) {
    for (let i = issue.path.length - 1; i >= 0; i--) {
      const key = String(issue.path[i]);
      if (FIELD_MESSAGES[key]) return FIELD_MESSAGES[key];
    }
  }
  return "ข้อมูลคำสั่งซื้อไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง";
}

export async function POST(request: Request) {
  if (isCrossSiteRequest(request)) {
    return NextResponse.json({ message: "คำขอไม่ถูกต้อง" }, { status: 403 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ message: "กรุณาเข้าสู่ระบบก่อนสั่งซื้อ" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: validationMessage(parsed.error) }, { status: 400 });
  }

  const userId = new ObjectId(user.id);
  const { idempotencyKey } = parsed.data;
  const couponCode = parsed.data.couponCode?.toUpperCase() || undefined;
  const now = new Date();
  const undo: Array<() => Promise<void>> = [];

  try {
    const orders = await getOrdersCollection();

    // A repeated submit (double click, retry after a network error) returns the first order.
    if (idempotencyKey) {
      const existing = await orders.findOne({ userId, idempotencyKey });
      if (existing) return NextResponse.json({ order: toOrderView(existing) });
    }

    // Price on the server (catalog + Flash Sale round), then check the coupon.
    let priced = await priceOrderItems(parsed.data.items, now);
    let coupon: Awaited<ReturnType<typeof validateCoupon>>["coupon"] | null = null;
    if (couponCode) {
      const result = await validateCoupon(couponCode, user.id, priced, now);
      coupon = result.coupon;
      priced = applyDiscount(priced, coupon.code, result.discount);
    }

    // Reserve limited stock / coupon uses atomically; undone if the order is not saved.
    undo.push(await reserveFlashStock(priced.flashReservations));
    undo.push(await reserveProductStock(priced.stockReservations));
    if (coupon) undo.push(await reserveCouponUse(coupon));

    for (let attempt = 0; attempt < 5; attempt++) {
      const doc: OrderDocument = {
        orderNumber: generateOrderNumber(now),
        userId,
        customerEmail: user.email,
        customerName: user.name,
        items: priced.items,
        pricing: priced.pricing,
        shipping: parsed.data.shipping,
        paymentMethod: parsed.data.paymentMethod,
        status: "pending_verification",
        createdAt: now,
        updatedAt: now,
        statusHistory: [{ status: "pending_verification", at: now, by: user.email }],
        ...(idempotencyKey ? { idempotencyKey } : {}),
      };
      try {
        const inserted = await orders.insertOne(doc);
        undo.length = 0; // the order exists now: keep the reservations
        if (coupon) {
          await (await getCouponRedemptionsCollection()).insertOne({
            couponId: coupon._id,
            userId,
            orderId: inserted.insertedId,
            orderNumber: doc.orderNumber,
            discountAmount: priced.pricing.discount ?? 0,
            createdAt: now,
          });
        }
        // Start the (simulated) delivery timeline right away.
        const saved = { ...doc, _id: inserted.insertedId } as WithId<OrderDocument>;
        const tracking = await syncShipment(saved, now).catch(() => undefined);
        return NextResponse.json({ order: { ...toOrderView(saved), tracking } }, { status: 201 });
      } catch (error) {
        if (!isDuplicateKeyError(error)) throw error;
        if (error.keyPattern && "idempotencyKey" in error.keyPattern && idempotencyKey) {
          const existing = await orders.findOne({ userId, idempotencyKey });
          if (existing) {
            for (const u of undo) await u();
            return NextResponse.json({ order: toOrderView(existing) });
          }
        }
        // Order number collision: try again with a new number.
      }
    }
    throw new Error("Could not allocate an order number");
  } catch (error) {
    for (const u of undo) await u().catch(() => undefined);
    if (error instanceof OrderInputError) {
      return NextResponse.json({ message: error.message }, { status: error.status });
    }
    console.error("[orders] create failed", error);
    return NextResponse.json(
      { message: "บันทึกคำสั่งซื้อไม่สำเร็จ กรุณาลองใหม่อีกครั้ง (ระบบฐานข้อมูลขัดข้อง)" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/orders            -> the signed-in user's own orders
 * GET /api/orders?scope=all  -> every order (sales, warehouse and admin only)
 */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ message: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
  }

  const scope = new URL(request.url).searchParams.get("scope");
  const wantsAll = scope === "all";
  if (wantsAll && !hasAnyRole(user.roles, ORDER_VIEWER_ROLES)) {
    return NextResponse.json({ message: "บัญชีนี้ไม่มีสิทธิ์ดูคำสั่งซื้อของลูกค้าทั้งหมด" }, { status: 403 });
  }

  try {
    const orders = await getOrdersCollection();
    const filter = wantsAll ? {} : { userId: new ObjectId(user.id) };
    const docs = await orders.find(filter).sort({ createdAt: -1 }).limit(200).toArray();
    const views = await Promise.all(
      docs.map(async (doc) => {
        const tracking = await syncShipment(doc).catch((error) => {
          console.error("[orders] tracking failed", error);
          return undefined;
        });
        return { ...toOrderView(doc), tracking };
      })
    );
    return NextResponse.json({ orders: views });
  } catch (error) {
    console.error("[orders] list failed", error);
    return NextResponse.json({ message: "โหลดรายการคำสั่งซื้อไม่สำเร็จ" }, { status: 500 });
  }
}
