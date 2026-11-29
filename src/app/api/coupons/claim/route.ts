import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { getCouponsCollection, getUsersCollection } from "@/lib/db";
import { isCrossSiteRequest } from "@/lib/orders";

export const dynamic = "force-dynamic";

/** POST /api/coupons/claim { code } — collect a limited giveaway voucher ("เก็บโค้ด"). */
export async function POST(request: Request) {
  if (isCrossSiteRequest(request)) return NextResponse.json({ message: "คำขอไม่ถูกต้อง" }, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "กรุณาเข้าสู่ระบบเพื่อเก็บโค้ด" }, { status: 401 });

  const parsed = z.object({ code: z.string().trim().min(1).max(40) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "โค้ดไม่ถูกต้อง" }, { status: 400 });

  try {
    const coupons = await getCouponsCollection();
    const users = await getUsersCollection();
    const now = new Date();
    const coupon = await coupons.findOne({ code: parsed.data.code.toUpperCase() });
    if (!coupon || !coupon.isActive || now < coupon.startsAt || now > coupon.expiresAt) {
      return NextResponse.json({ message: "ไม่พบโค้ดนี้ หรือหมดเวลากิจกรรมแล้ว" }, { status: 404 });
    }
    if (!coupon.requiresClaim) return NextResponse.json({ message: "โค้ดนี้ใช้ได้ทันทีโดยไม่ต้องเก็บ" });

    const uid = new ObjectId(user.id);
    const already = await users.findOne({ _id: uid, claimedCouponIds: coupon._id });
    if (already) return NextResponse.json({ message: "คุณเก็บโค้ดนี้แล้ว" });

    // Take one of the limited claims atomically, then add it to the user's wallet.
    const filter =
      coupon.claimLimit === null
        ? { _id: coupon._id }
        : { _id: coupon._id, claimedCount: { $lt: coupon.claimLimit } };
    const taken = await coupons.findOneAndUpdate(filter, { $inc: { claimedCount: 1 } });
    if (!taken) return NextResponse.json({ message: "เสียใจด้วย โค้ดนี้ถูกเก็บครบแล้ว" }, { status: 409 });

    const result = await users.updateOne({ _id: uid }, { $addToSet: { claimedCouponIds: coupon._id } });
    if (result.modifiedCount === 0) {
      // Claimed twice at the same moment: give the extra claim back.
      await coupons.updateOne({ _id: coupon._id }, { $inc: { claimedCount: -1 } });
    }
    return NextResponse.json({ message: "เก็บโค้ดเรียบร้อย ใช้ได้ตอนชำระเงิน" }, { status: 201 });
  } catch (error) {
    console.error("[coupons] claim failed", error);
    return NextResponse.json({ message: "เก็บโค้ดไม่สำเร็จ กรุณาลองใหม่" }, { status: 500 });
  }
}
