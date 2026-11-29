import { hash } from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getUsersCollection } from "@/lib/db";

const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).refine((value) => new TextEncoder().encode(value).length <= 72),
  corporateRegistration: z.boolean().optional(),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "กรุณาตรวจสอบชื่อ อีเมล และรหัสผ่าน (อย่างน้อย 8 ตัวอักษร)" }, { status: 400 });
  }

  const name = parsed.data.name;
  const email = parsed.data.email.toLowerCase();
  try {
    const users = await getUsersCollection();
    const existing = await users.findOne({ email }, { projection: { _id: 1 } });
    if (existing) {
      return NextResponse.json({ message: "อีเมลนี้ถูกใช้สมัครแล้ว" }, { status: 409 });
    }

    const passwordHash = await hash(parsed.data.password, 12);
    await users.insertOne({
      name,
      email,
      passwordHash,
      roles: ["customer"],
      isActive: true,
      corporateRegistration: parsed.data.corporateRegistration ?? false,
      createdAt: new Date(),
    });

    return NextResponse.json({ message: "สมัครสมาชิกสำเร็จ กรุณาเข้าสู่ระบบ" }, { status: 201 });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
      return NextResponse.json({ message: "อีเมลนี้ถูกใช้สมัครแล้ว" }, { status: 409 });
    }
    return NextResponse.json({ message: "ระบบสมัครสมาชิกขัดข้อง กรุณาลองใหม่ภายหลัง" }, { status: 500 });
  }
}
