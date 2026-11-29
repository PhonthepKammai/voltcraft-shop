// Coupon rules: types and pure discount calculation. Client-safe.
// Field names follow the course blueprint's Coupon collection.

export type CouponType = "percent" | "fixed";

export interface CouponRule {
  code: string;
  title: string;
  type: CouponType;
  /** Percent (1–100) or baht amount. */
  value: number;
  /** Cap for percent coupons, in baht. */
  maxDiscount?: number | null;
  /** Minimum spend on eligible items, in baht. */
  minSpend: number;
  /** Empty = all products. */
  applicableProductIds: string[];
  /** Category names; empty = all categories. */
  applicableCategoryIds: string[];
  usageLimit: number | null;
  usedCount: number;
  perUserLimit: number;
  /** Must be collected ("เก็บโค้ด") before use; claimLimit = number of giveaways. */
  requiresClaim: boolean;
  claimLimit: number | null;
  claimedCount: number;
  startsAt: Date | string;
  expiresAt: Date | string;
  isActive: boolean;
}

export interface CouponLine {
  productId: string;
  category: string;
  lineTHB: number;
}

export interface CouponView {
  code: string;
  title: string;
  type: CouponType;
  value: number;
  maxDiscount: number | null;
  minSpend: number;
  applicableProductIds: string[];
  applicableCategoryIds: string[];
  requiresClaim: boolean;
  claimsLeft: number | null;
  usesLeft: number | null;
  expiresAt: string;
  /** For the signed-in viewer. */
  claimed: boolean;
  usedByMe: number;
  perUserLimit: number;
}

export function eligibleSubtotal(rule: Pick<CouponRule, "applicableProductIds" | "applicableCategoryIds">, lines: CouponLine[]) {
  return lines
    .filter(
      (l) =>
        (rule.applicableProductIds.length === 0 || rule.applicableProductIds.includes(l.productId)) &&
        (rule.applicableCategoryIds.length === 0 || rule.applicableCategoryIds.includes(l.category))
    )
    .reduce((sum, l) => sum + l.lineTHB, 0);
}

export function discountFor(rule: Pick<CouponRule, "type" | "value" | "maxDiscount">, eligibleTHB: number) {
  if (eligibleTHB <= 0) return 0;
  const raw = rule.type === "percent" ? Math.floor((eligibleTHB * rule.value) / 100) : rule.value;
  const capped = rule.type === "percent" && rule.maxDiscount ? Math.min(raw, rule.maxDiscount) : raw;
  return Math.max(0, Math.min(capped, eligibleTHB));
}

export function describeCoupon(c: Pick<CouponView, "type" | "value" | "maxDiscount" | "minSpend">) {
  const off = c.type === "percent" ? `ลด ${c.value}%` : `ลด ฿${c.value.toLocaleString("th-TH")}`;
  const cap = c.type === "percent" && c.maxDiscount ? ` สูงสุด ฿${c.maxDiscount.toLocaleString("th-TH")}` : "";
  const min = c.minSpend > 0 ? `ขั้นต่ำ ฿${c.minSpend.toLocaleString("th-TH")}` : "ไม่มีขั้นต่ำ";
  return { headline: `${off}${cap}`, condition: min };
}
