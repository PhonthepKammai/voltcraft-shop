import "server-only";
import { randomBytes } from "crypto";
import { ObjectId, type WithId } from "mongodb";
import { FLASH_PER_ORDER_LIMIT, flashCounterKey, getFlashRounds } from "@/app/portal/storefront/flashSale";
import { calculateCartTotals } from "@/app/portal/storefront/pricing";
import { listProducts } from "./catalog";
import { discountFor, eligibleSubtotal, type CouponLine } from "./couponRules";
import { getCountersCollection, getCouponRedemptionsCollection, getCouponsCollection, getProductsCollection, getUsersCollection, type CouponDocument, type OrderDocument, type OrderItemDocument, type UserDocument } from "./db";
import { MAX_QUANTITY_PER_ITEM, type CreateOrderRequest, type OrderView } from "./orderTypes";

type Role = UserDocument["roles"][number];

/** Roles that may see every customer's orders. */
export const ORDER_VIEWER_ROLES: Role[] = ["sales", "warehouse", "admin"];
/** Roles that may change an order's verification status. */
export const ORDER_EDITOR_ROLES: Role[] = ["sales", "admin"];

export function hasAnyRole(roles: Role[], allowed: Role[]) {
  return roles.some((role) => allowed.includes(role));
}

export class OrderInputError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
  }
}

export interface FlashReservation {
  key: string;
  quantity: number;
  limit: number;
  modelCode: string;
}

export interface StockReservation {
  sku: string;
  quantity: number;
  modelCode: string;
}

/**
 * Builds order lines and totals from the products in MongoDB and the server's
 * clock. Only product ids, quantities and add-on choices come from the browser.
 * Items in the running Flash Sale round get the flash price (max
 * FLASH_PER_ORDER_LIMIT each). All amounts are whole baht.
 */
export async function priceOrderItems(requested: CreateOrderRequest["items"], now: Date = new Date()) {
  const merged = new Map<string, CreateOrderRequest["items"][number]>();
  for (const item of requested) {
    const prev = merged.get(item.productId);
    merged.set(
      item.productId,
      prev
        ? {
            ...item,
            quantity: prev.quantity + item.quantity,
            addOnInstallation: prev.addOnInstallation || item.addOnInstallation,
            addOnHaulAway: prev.addOnHaulAway || item.addOnHaulAway,
          }
        : item
    );
  }

  // The whole active catalog decides the flash round, so every request agrees on it.
  const catalog = await listProducts();
  const { current: round } = getFlashRounds(now, catalog);
  const items: OrderItemDocument[] = [];
  const flashReservations: FlashReservation[] = [];
  const stockReservations: StockReservation[] = [];

  for (const item of merged.values()) {
    const product = catalog.find((p) => p.id === item.productId);
    if (!product) throw new OrderInputError("มีสินค้าในตะกร้าที่ไม่มีในระบบแล้ว กรุณาลบออกแล้วลองใหม่");
    if (!product.inStock) {
      throw new OrderInputError(`สินค้า ${product.modelCode} หมดสต็อกชั่วคราว กรุณาลบออกจากตะกร้า`, 409);
    }
    if (item.quantity > MAX_QUANTITY_PER_ITEM) {
      throw new OrderInputError(`สั่ง ${product.modelCode} ได้สูงสุด ${MAX_QUANTITY_PER_ITEM} ชิ้นต่อคำสั่งซื้อ`);
    }
    if (item.quantity > product.stock) {
      throw new OrderInputError(`สินค้า ${product.modelCode} เหลือในสต็อกเพียง ${product.stock} ชิ้น`, 409);
    }

    const flash = round.items.find((f) => f.productId === product.id);
    if (flash && item.quantity > FLASH_PER_ORDER_LIMIT) {
      throw new OrderInputError(
        `สินค้า Flash Sale (${product.modelCode}) จำกัด ${FLASH_PER_ORDER_LIMIT} ชิ้นต่อคำสั่งซื้อ กรุณาลดจำนวน`
      );
    }
    const unitPrice = flash ? flash.flashPrice : product.price;
    if (flash) {
      flashReservations.push({
        key: flashCounterKey(round.id, product.id),
        quantity: item.quantity,
        limit: flash.stockLimit,
        modelCode: product.modelCode,
      });
    }
    stockReservations.push({ sku: product.id, quantity: item.quantity, modelCode: product.modelCode });

    items.push({
      productId: product.id,
      modelCode: product.modelCode,
      name: product.name,
      image: product.image,
      category: product.category,
      unitPrice,
      originalUnitPrice: product.originalPrice,
      quantity: item.quantity,
      addOnInstallation: item.addOnInstallation,
      addOnHaulAway: item.addOnHaulAway,
      lineTotal: unitPrice * item.quantity,
      ...(flash ? { flashRoundId: round.id } : {}),
    });
  }

  const totals = calculateCartTotals(
    items.map((i) => ({
      price: i.unitPrice,
      originalPrice: i.originalUnitPrice,
      quantity: i.quantity,
      addOnInstallation: i.addOnInstallation,
    }))
  );

  const pricing: OrderDocument["pricing"] = {
    subtotal: totals.subtotal,
    installCount: totals.installCount,
    addOns: totals.addOns,
    shippingFee: totals.shippingFee,
    totalSavings: totals.totalSavings,
    discount: 0,
    total: totals.finalTotal,
  };
  return { items, flashReservations, stockReservations, pricing };
}

export type PricedOrder = Awaited<ReturnType<typeof priceOrderItems>>;

// ---------------------------------------------------------------------------
// Coupons
// ---------------------------------------------------------------------------

export function couponLines(items: OrderItemDocument[]): CouponLine[] {
  return items.map((i) => ({
    productId: i.productId,
    category: i.category ?? "",
    lineTHB: i.unitPrice * i.quantity,
  }));
}

/**
 * Checks a coupon code for this user and order. Returns the coupon and the
 * discount, or throws OrderInputError with a Thai message explaining why not.
 */
export async function validateCoupon(
  code: string,
  userId: string,
  priced: PricedOrder,
  now: Date = new Date()
): Promise<{ coupon: WithId<CouponDocument>; discount: number }> {
  const coupons = await getCouponsCollection();
  const coupon = await coupons.findOne({ code: code.trim().toUpperCase() });
  if (!coupon || !coupon.isActive) throw new OrderInputError("ไม่พบโค้ดส่วนลดนี้");
  if (now < new Date(coupon.startsAt)) throw new OrderInputError("โค้ดนี้ยังไม่เริ่มใช้งาน");
  if (now > new Date(coupon.expiresAt)) throw new OrderInputError("โค้ดนี้หมดอายุแล้ว");
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    throw new OrderInputError("โค้ดนี้ถูกใช้ครบจำนวนแล้ว");
  }

  const uid = new ObjectId(userId);
  if (coupon.requiresClaim) {
    const user = await (await getUsersCollection()).findOne({ _id: uid }, { projection: { claimedCouponIds: 1 } });
    if (!user?.claimedCouponIds?.some((id) => id.equals(coupon._id))) {
      throw new OrderInputError("กรุณากด \"เก็บโค้ด\" ก่อนใช้โค้ดนี้");
    }
  }
  const used = await (await getCouponRedemptionsCollection()).countDocuments({ couponId: coupon._id, userId: uid });
  if (used >= coupon.perUserLimit) throw new OrderInputError("คุณใช้โค้ดนี้ครบจำนวนสิทธิ์แล้ว");

  const eligible = eligibleSubtotal(coupon, couponLines(priced.items));
  if (eligible === 0) throw new OrderInputError("โค้ดนี้ใช้ไม่ได้กับสินค้าในตะกร้า");
  if (eligible < coupon.minSpend) {
    throw new OrderInputError(
      `ยอดสินค้าที่ร่วมรายการยังไม่ถึงขั้นต่ำ ฿${coupon.minSpend.toLocaleString("th-TH")}`
    );
  }
  return { coupon, discount: discountFor(coupon, eligible) };
}

export function applyDiscount(priced: PricedOrder, couponCode: string, discount: number): PricedOrder {
  const total = Math.max(0, priced.pricing.total - discount);
  return {
    ...priced,
    pricing: {
      ...priced.pricing,
      discount,
      couponCode,
      total,
    },
  };
}

// ---------------------------------------------------------------------------
// Atomic reservations (Counter / Coupon collections)
// ---------------------------------------------------------------------------

/** Reserves Flash Sale units; all or nothing. Returns a function that gives them back. */
export async function reserveFlashStock(reservations: FlashReservation[]) {
  const counters = await getCountersCollection();
  const done: FlashReservation[] = [];
  const release = async () => {
    for (const r of done) await counters.updateOne({ key: r.key }, { $inc: { seq: -r.quantity } });
  };
  for (const r of reservations) {
    await counters.updateOne({ key: r.key }, { $setOnInsert: { seq: 0 } }, { upsert: true });
    const ok = await counters.findOneAndUpdate(
      { key: r.key, seq: { $lte: r.limit - r.quantity } },
      { $inc: { seq: r.quantity } }
    );
    if (!ok) {
      await release();
      throw new OrderInputError(
        `Flash Sale ของ ${r.modelCode} เหลือไม่พอ กรุณาลดจำนวนหรือรอรอบถัดไป`,
        409
      );
    }
    done.push(r);
  }
  return release;
}

/**
 * Takes the ordered units out of `products.stock`; all or nothing. Each update
 * only matches while enough stock is left, so two buyers can't both get the
 * last unit. Returns a function that puts the units back.
 */
export async function reserveProductStock(reservations: StockReservation[]) {
  const products = await getProductsCollection();
  const done: StockReservation[] = [];
  const release = async () => {
    for (const r of done) await products.updateOne({ sku: r.sku }, { $inc: { stock: r.quantity } });
  };
  for (const r of reservations) {
    const ok = await products.findOneAndUpdate(
      { sku: r.sku, status: "active", stock: { $gte: r.quantity } },
      { $inc: { stock: -r.quantity }, $set: { updatedAt: new Date() } }
    );
    if (!ok) {
      await release();
      throw new OrderInputError(`สินค้า ${r.modelCode} เหลือไม่พอแล้ว กรุณาลดจำนวนหรือลบออกจากตะกร้า`, 409);
    }
    done.push(r);
  }
  return release;
}

/** Counts one use of the coupon if its usage limit allows. Returns a function that undoes it. */
export async function reserveCouponUse(coupon: WithId<CouponDocument>) {
  const coupons = await getCouponsCollection();
  const filter =
    coupon.usageLimit === null
      ? { _id: coupon._id }
      : { _id: coupon._id, usedCount: { $lt: coupon.usageLimit } };
  const ok = await coupons.findOneAndUpdate(filter, { $inc: { usedCount: 1 } });
  if (!ok) throw new OrderInputError("โค้ดนี้ถูกใช้ครบจำนวนแล้ว", 409);
  return async () => {
    await coupons.updateOne({ _id: coupon._id }, { $inc: { usedCount: -1 } });
  };
}

// ---------------------------------------------------------------------------

export function generateOrderNumber(now = new Date()) {
  const date = now.toISOString().slice(0, 10).replaceAll("-", "");
  return `VC-${date}-${randomBytes(3).toString("hex").toUpperCase()}`;
}

/**
 * Orders saved before the catalog moved to baht stored USD amounts. Two older
 * shapes exist: { subtotalUSD, addOnsUSD, shippingUSD, totalTHB, discountTHB, usdToThb }
 * and { subtotal, addOns, shippingFee (USD), totalUSD, total (THB), usdToThb }.
 * They are converted to baht when shown; new orders are stored in baht.
 */
const LEGACY_USD_TO_THB = 34.5;
type LegacyPricing = Partial<Record<
  | "subtotalUSD" | "addOnsUSD" | "shippingUSD" | "totalSavingsUSD" | "totalUSD" | "totalTHB" | "discountTHB" | "usdToThb"
  | "subtotal" | "addOns" | "shippingFee" | "totalSavings" | "total" | "discount" | "installCount",
  number
>> & { couponCode?: string };

function isLegacyPricing(p: OrderDocument["pricing"]) {
  const l = p as LegacyPricing;
  return l.usdToThb !== undefined || l.totalUSD !== undefined || l.totalTHB !== undefined || l.subtotalUSD !== undefined;
}

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);

function pricingView(p: OrderDocument["pricing"]): OrderView["pricing"] {
  const l = p as LegacyPricing;
  if (isLegacyPricing(p)) {
    const rate = num(l.usdToThb) ?? LEGACY_USD_TO_THB;
    const thb = (usd: number | undefined) => Math.round((usd ?? 0) * rate);
    const total = num(l.totalTHB) ?? num(l.total) ?? thb(num(l.totalUSD));
    return {
      subtotal: thb(num(l.subtotalUSD) ?? num(l.subtotal)),
      installCount: num(l.installCount) ?? 0,
      addOns: thb(num(l.addOnsUSD) ?? num(l.addOns)),
      shippingFee: thb(num(l.shippingUSD) ?? num(l.shippingFee)),
      totalSavings: thb(num(l.totalSavingsUSD) ?? num(l.totalSavings)),
      discount: num(l.discountTHB) ?? num(l.discount) ?? 0,
      ...(l.couponCode ? { couponCode: l.couponCode } : {}),
      total,
    };
  }
  return {
    subtotal: p.subtotal,
    installCount: p.installCount,
    addOns: p.addOns,
    shippingFee: p.shippingFee,
    totalSavings: p.totalSavings,
    discount: p.discount ?? 0,
    ...(p.couponCode ? { couponCode: p.couponCode } : {}),
    total: p.total,
  };
}

export function toOrderView(order: WithId<OrderDocument> | OrderDocument): OrderView {
  const legacyOrder = isLegacyPricing(order.pricing);
  return {
    orderNumber: order.orderNumber,
    status: order.status,
    paymentMethod: order.paymentMethod,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    items: order.items.map((i) => {
      const legacy = i as typeof i & { unitPriceUSD?: number };
      const rate = num((order.pricing as LegacyPricing).usdToThb) ?? LEGACY_USD_TO_THB;
      // Old orders kept USD unit prices (in unitPriceUSD, or in unitPrice before that).
      const unitPrice = legacyOrder
        ? Math.round((num(legacy.unitPriceUSD) ?? num(legacy.unitPrice) ?? 0) * rate)
        : i.unitPrice;
      return {
        productId: i.productId,
        modelCode: i.modelCode,
        name: i.name,
        // Old orders have no image saved; fall back to the product photo file.
        image: i.image || `/products/${i.productId}.png`,
        unitPrice,
        quantity: i.quantity,
        addOnInstallation: i.addOnInstallation,
        addOnHaulAway: i.addOnHaulAway,
        lineTotal: unitPrice * i.quantity,
        ...(i.flashRoundId ? { flashRoundId: i.flashRoundId } : {}),
      };
    }),
    pricing: pricingView(order.pricing),
    shipping: order.shipping,
    salesNote: order.salesNote,
    verifiedBy: order.verifiedBy,
  };
}

/**
 * Rejects state-changing requests sent from another site. SameSite=Lax
 * cookies already block most of these; this is a second check.
 */
export function isCrossSiteRequest(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host !== host;
  } catch {
    return true;
  }
}

export function isDuplicateKeyError(error: unknown): error is { code: number; keyPattern?: Record<string, unknown> } {
  return typeof error === "object" && error !== null && "code" in error && (error as { code: unknown }).code === 11000;
}
