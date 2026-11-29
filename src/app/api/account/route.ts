import { NextResponse } from "next/server";
import { firstMessage, profileSchema, toAccountView } from "@/lib/account";
import { requireAccount } from "@/lib/accountAuth";

export const dynamic = "force-dynamic";

/** GET /api/account — the signed-in user's profile and saved addresses. */
export async function GET(request: Request) {
  try {
    const ctx = await requireAccount(request);
    if (ctx instanceof NextResponse) return ctx;
    return NextResponse.json(toAccountView(ctx.user));
  } catch (error) {
    console.error("[account] read failed", error);
    return NextResponse.json({ message: "โหลดข้อมูลบัญชีไม่สำเร็จ" }, { status: 500 });
  }
}

/** PATCH /api/account — update name, phone and delivery preferences. */
export async function PATCH(request: Request) {
  const parsed = profileSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: firstMessage(parsed.error) }, { status: 400 });
  try {
    const ctx = await requireAccount(request);
    if (ctx instanceof NextResponse) return ctx;
    const { name, phone, installWindow, notifyLine, notifySms } = parsed.data;
    const updated = await ctx.users.findOneAndUpdate(
      { _id: ctx._id },
      { $set: { name, phone, preferences: { installWindow, notifyLine, notifySms }, updatedAt: new Date() } },
      { returnDocument: "after" }
    );
    return NextResponse.json(toAccountView(updated ?? ctx.user));
  } catch (error) {
    console.error("[account] update failed", error);
    return NextResponse.json({ message: "บันทึกข้อมูลไม่สำเร็จ" }, { status: 500 });
  }
}
