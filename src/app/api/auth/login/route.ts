import { compare } from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createSessionToken, setSessionCookie } from "@/lib/auth";
import { getUsersCollection } from "@/lib/db";

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(72),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "กรุณากรอกอีเมลและรหัสผ่านให้ถูกต้อง" }, { status: 400 });
  }

  try {
    const user = await (await getUsersCollection()).findOne({
      email: parsed.data.email.toLowerCase(),
    });
    if (user && !user.passwordHash) {
      return NextResponse.json(
        { message: "บัญชีนี้สมัครด้วย Google กรุณากด \"เข้าสู่ระบบด้วย Google\"" },
        { status: 401 }
      );
    }
    if (!user || !user.passwordHash || !(await compare(parsed.data.password, user.passwordHash))) {
      return NextResponse.json({ message: "อีเมลหรือรหัสผ่านไม่ถูกต้อง" }, { status: 401 });
    }
    if (!user.isActive) {
      return NextResponse.json({ message: "บัญชีนี้ถูกระงับชั่วคราว กรุณาติดต่อผู้ดูแลระบบ" }, { status: 403 });
    }

    const token = await createSessionToken({ ...user, _id: user._id });
    const response = NextResponse.json({
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        roles: user.roles,
        isActive: user.isActive,
      },
    });
    setSessionCookie(response, token);
    return response;
  } catch {
    return NextResponse.json({ message: "ระบบเข้าสู่ระบบขัดข้อง กรุณาตรวจการเชื่อมต่อฐานข้อมูล" }, { status: 500 });
  }
}
