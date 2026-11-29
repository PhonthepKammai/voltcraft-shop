import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getCurrentUser } from "@/lib/auth";
import { getCouponRedemptionsCollection, getCouponsCollection, getUsersCollection } from "@/lib/db";
import type { CouponView } from "@/lib/couponRules";

export const dynamic = "force-dynamic";

/** GET /api/coupons — vouchers running now, with the signed-in user's claim/use state. */
export async function GET() {
  try {
    const now = new Date();
    const coupons = await (await getCouponsCollection())
      .find({ isActive: true, startsAt: { $lte: now }, expiresAt: { $gte: now } })
      .sort({ value: 1 })
      .toArray();

    const user = await getCurrentUser();
    let claimed: ObjectId[] = [];
    const usedBy = new Map<string, number>();
    if (user) {
      const uid = new ObjectId(user.id);
      const doc = await (await getUsersCollection()).findOne({ _id: uid }, { projection: { claimedCouponIds: 1 } });
      claimed = doc?.claimedCouponIds ?? [];
      const redemptions = await (await getCouponRedemptionsCollection()).find({ userId: uid }).toArray();
      for (const r of redemptions) usedBy.set(r.couponId.toString(), (usedBy.get(r.couponId.toString()) ?? 0) + 1);
    }

    const views: CouponView[] = coupons.map((c) => ({
      code: c.code,
      title: c.title,
      type: c.type,
      value: c.value,
      maxDiscount: c.maxDiscount ?? null,
      minSpend: c.minSpend,
      applicableProductIds: c.applicableProductIds,
      applicableCategoryIds: c.applicableCategoryIds,
      requiresClaim: c.requiresClaim,
      claimsLeft: c.claimLimit === null ? null : Math.max(0, c.claimLimit - c.claimedCount),
      usesLeft: c.usageLimit === null ? null : Math.max(0, c.usageLimit - c.usedCount),
      expiresAt: new Date(c.expiresAt).toISOString(),
      claimed: !c.requiresClaim || claimed.some((id) => id.equals(c._id)),
      usedByMe: usedBy.get(c._id.toString()) ?? 0,
      perUserLimit: c.perUserLimit,
    }));
    return NextResponse.json({ coupons: views, signedIn: Boolean(user) });
  } catch (error) {
    console.error("[coupons] list failed", error);
    return NextResponse.json({ message: "โหลดโค้ดส่วนลดไม่สำเร็จ" }, { status: 500 });
  }
}
