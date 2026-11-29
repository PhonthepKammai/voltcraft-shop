import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { getOrdersCollection, type OrderDocument } from "@/lib/db";
import type { UpdateFilter } from "mongodb";
import { hasAnyRole, isCrossSiteRequest, ORDER_EDITOR_ROLES, ORDER_VIEWER_ROLES, toOrderView } from "@/lib/orders";
import { holdShipment, resumeShipment, syncShipment } from "@/lib/shipments";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ orderNumber: string }> };

const ORDER_NUMBER_PATTERN = /^VC-\d{8}-[0-9A-F]{6}$/;
const NOT_FOUND = { message: "ไม่พบคำสั่งซื้อนี้" };

/** Owner or staff only. Other users get 404 so order numbers can't be probed. */
export async function GET(_request: Request, { params }: Context) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "กรุณาเข้าสู่ระบบ" }, { status: 401 });

  const { orderNumber } = await params;
  if (!ORDER_NUMBER_PATTERN.test(orderNumber)) return NextResponse.json(NOT_FOUND, { status: 404 });

  try {
    const orders = await getOrdersCollection();
    const filter = hasAnyRole(user.roles, ORDER_VIEWER_ROLES)
      ? { orderNumber }
      : { orderNumber, userId: new ObjectId(user.id) };
    const order = await orders.findOne(filter);
    if (!order) return NextResponse.json(NOT_FOUND, { status: 404 });
    const tracking = await syncShipment(order).catch(() => undefined);
    return NextResponse.json({ order: { ...toOrderView(order), tracking } });
  } catch (error) {
    console.error("[orders] read failed", error);
    return NextResponse.json({ message: "โหลดคำสั่งซื้อไม่สำเร็จ" }, { status: 500 });
  }
}

const patchSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("approve") }),
  z.object({ action: z.literal("flag"), note: z.string().trim().min(3).max(500) }),
]);

/** Sales/admin only: approve an order to the warehouse queue, or flag a payment issue. */
export async function PATCH(request: Request, { params }: Context) {
  if (isCrossSiteRequest(request)) {
    return NextResponse.json({ message: "คำขอไม่ถูกต้อง" }, { status: 403 });
  }
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
  if (!hasAnyRole(user.roles, ORDER_EDITOR_ROLES)) {
    return NextResponse.json({ message: "บัญชีนี้ไม่มีสิทธิ์แก้ไขสถานะคำสั่งซื้อ" }, { status: 403 });
  }

  const { orderNumber } = await params;
  if (!ORDER_NUMBER_PATTERN.test(orderNumber)) return NextResponse.json(NOT_FOUND, { status: 404 });

  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ message: "กรุณาระบุการดำเนินการ และหมายเหตุ (อย่างน้อย 3 ตัวอักษร) ให้ถูกต้อง" }, { status: 400 });
  }

  const now = new Date();
  const update: UpdateFilter<OrderDocument> =
    parsed.data.action === "approve"
      ? {
          $set: { status: "approved" as const, verifiedBy: user.name, updatedAt: now },
          $unset: { salesNote: "" },
          $push: { statusHistory: { status: "approved" as const, at: now, by: user.email } },
        }
      : {
          $set: { status: "payment_issue" as const, salesNote: parsed.data.note, updatedAt: now },
          $unset: { verifiedBy: "" },
          $push: {
            statusHistory: { status: "payment_issue" as const, at: now, by: user.email, note: parsed.data.note },
          },
        };

  try {
    const orders = await getOrdersCollection();
    const result = await orders.findOneAndUpdate({ orderNumber }, update, { returnDocument: "after" });
    if (!result) return NextResponse.json(NOT_FOUND, { status: 404 });
    // Payment issue pauses the delivery timeline; approving resumes it.
    if (parsed.data.action === "flag") await holdShipment(result._id, now);
    else await resumeShipment(result._id, now);
    const tracking = await syncShipment(result, now).catch(() => undefined);
    return NextResponse.json({ order: { ...toOrderView(result), tracking } });
  } catch (error) {
    console.error("[orders] update failed", error);
    return NextResponse.json({ message: "อัปเดตสถานะคำสั่งซื้อไม่สำเร็จ" }, { status: 500 });
  }
}
