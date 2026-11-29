import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { applyDiscount, OrderInputError, priceOrderItems, toOrderView, validateCoupon } from "@/lib/orders";
import { MAX_CART_LINES, MAX_QUANTITY_PER_ITEM, type OrderQuote } from "@/lib/orderTypes";

export const dynamic = "force-dynamic";

const quoteSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().trim().min(1).max(64),
        quantity: z.number().int().min(1).max(MAX_QUANTITY_PER_ITEM),
        addOnInstallation: z.boolean().default(false),
        addOnHaulAway: z.boolean().default(false),
      })
    )
    .min(1)
    .max(MAX_CART_LINES),
  couponCode: z.string().trim().max(40).optional(),
});

/**
 * POST /api/orders/quote — the server's price for a cart (Flash Sale prices and
 * coupon discount included). Used by checkout for display; nothing is saved.
 */
export async function POST(request: Request) {
  const parsed = quoteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "ตะกร้าสินค้าไม่ถูกต้อง" }, { status: 400 });

  try {
    const now = new Date();
    let priced = await priceOrderItems(parsed.data.items, now);
    let couponError: string | undefined;
    const code = parsed.data.couponCode?.toUpperCase();
    if (code) {
      const user = await getCurrentUser();
      if (!user) {
        couponError = "กรุณาเข้าสู่ระบบเพื่อใช้โค้ดส่วนลด";
      } else {
        try {
          const { coupon, discount } = await validateCoupon(code, user.id, priced, now);
          priced = applyDiscount(priced, coupon.code, discount);
        } catch (error) {
          if (!(error instanceof OrderInputError)) throw error;
          couponError = error.message;
        }
      }
    }
    const view = toOrderView({
      orderNumber: "",
      status: "pending_verification",
      paymentMethod: "cod",
      createdAt: now,
      updatedAt: now,
      customerName: "",
      customerEmail: "",
      userId: undefined as never,
      items: priced.items,
      pricing: priced.pricing,
      shipping: { fullName: "", phone: "", addressLine: "", district: "", province: "", postalCode: "" },
      statusHistory: [],
    });
    const quote: OrderQuote = { items: view.items, pricing: view.pricing, ...(couponError ? { couponError } : {}) };
    return NextResponse.json(quote);
  } catch (error) {
    if (error instanceof OrderInputError) {
      return NextResponse.json({ message: error.message }, { status: error.status });
    }
    console.error("[orders] quote failed", error);
    return NextResponse.json({ message: "คำนวณยอดไม่สำเร็จ กรุณาลองใหม่" }, { status: 500 });
  }
}
