import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/server/db/connect";
import { Coupon, CouponRedemption, User } from "@/server/models";
import { getSessionUser } from "@/lib/auth";
import type { CouponView } from "@/lib/couponRules";

export const dynamic = "force-dynamic";

/** GET /api/coupons — vouchers running now, with the signed-in user's claim/use state. */
export async function GET() {
  try {
    await connectDB();

    const now = new Date();
    const coupons = await Coupon.find({
      isActive: true,
      startsAt: { $lte: now },
      expiresAt: { $gte: now },
    })
      .sort({ value: 1 })
      .lean();

    const user = await getSessionUser();
    const claimedSet = new Set<string>();
    const usedBy = new Map<string, number>();

    if (user && Types.ObjectId.isValid(user.id)) {
      const uid = new Types.ObjectId(user.id);

      const userDoc = await User.findById(uid)
        .select("claimedCouponIds")
        .lean<{ claimedCouponIds?: Array<Types.ObjectId | string> } | null>();

      for (const id of userDoc?.claimedCouponIds ?? []) {
        claimedSet.add(String(id));
      }

      const redemptions = await CouponRedemption.find({ userId: uid })
        .select("couponId")
        .lean<Array<{ couponId: Types.ObjectId | string }>>();

      for (const r of redemptions) {
        const key = String(r.couponId);
        usedBy.set(key, (usedBy.get(key) ?? 0) + 1);
      }
    }

    const views: CouponView[] = coupons.map((c) => {
      const couponIdStr = String(c._id);
      const claimLimit = typeof c.claimLimit === "number" ? c.claimLimit : null;
      const usageLimit = typeof c.usageLimit === "number" ? c.usageLimit : null;
      const claimedCount = typeof c.claimedCount === "number" ? c.claimedCount : 0;
      const usedCount = typeof c.usedCount === "number" ? c.usedCount : 0;

      return {
        code: String(c.code),
        title: String(c.title),
        type: c.type,
        value: Number(c.value),
        maxDiscount: c.maxDiscount ?? null,
        minSpend: Number(c.minSpend ?? 0),
        applicableProductIds: Array.isArray(c.applicableProductIds)
          ? c.applicableProductIds.map(String)
          : [],
        applicableCategoryIds: Array.isArray(c.applicableCategoryIds)
          ? c.applicableCategoryIds.map(String)
          : [],
        requiresClaim: Boolean(c.requiresClaim),
        claimsLeft: claimLimit === null ? null : Math.max(0, claimLimit - claimedCount),
        usesLeft: usageLimit === null ? null : Math.max(0, usageLimit - usedCount),
        expiresAt: new Date(c.expiresAt).toISOString(),
        claimed: !c.requiresClaim || claimedSet.has(couponIdStr),
        usedByMe: usedBy.get(couponIdStr) ?? 0,
        perUserLimit: typeof c.perUserLimit === "number" ? c.perUserLimit : 1,
      };
    });

    return NextResponse.json({ coupons: views, signedIn: Boolean(user) });
  } catch (error) {
    console.error("[coupons] list failed", error);
    return NextResponse.json({ message: "โหลดโค้ดส่วนลดไม่สำเร็จ" }, { status: 500 });
  }
}