import { compare, hash } from "bcryptjs";
import { NextResponse } from "next/server";
import { firstMessage, passwordSchema } from "@/lib/account";
import { requireAccount } from "@/lib/accountAuth";

/**
 * POST /api/account/password — change the password (the current one must be
 * correct). Accounts created with Google have no password yet and can set one.
 */
export async function POST(request: Request) {
  const parsed = passwordSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: firstMessage(parsed.error) }, { status: 400 });
  try {
    const ctx = await requireAccount(request);
    if (ctx instanceof NextResponse) return ctx;
    const { currentPassword, newPassword } = parsed.data;
    if (ctx.user.passwordHash) {
      if (!currentPassword || !(await compare(currentPassword, ctx.user.passwordHash))) {
        return NextResponse.json({ message: "รหัสผ่านปัจจุบันไม่ถูกต้อง" }, { status: 400 });
      }
      if (await compare(newPassword, ctx.user.passwordHash)) {
        return NextResponse.json({ message: "รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านเดิม" }, { status: 400 });
      }
    }
    await ctx.users.updateOne({ _id: ctx._id }, { $set: { passwordHash: await hash(newPassword, 12), updatedAt: new Date() } });
    return NextResponse.json({ message: ctx.user.passwordHash ? "เปลี่ยนรหัสผ่านแล้ว" : "ตั้งรหัสผ่านแล้ว" });
  } catch (error) {
    console.error("[account] password failed", error);
    return NextResponse.json({ message: "เปลี่ยนรหัสผ่านไม่สำเร็จ" }, { status: 500 });
  }
}
