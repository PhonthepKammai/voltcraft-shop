import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/server/db/connect";
import { Brand, Category, Product, User } from "@/server/models";

export async function POST() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Disabled in production" }, { status: 403 });
  }

  await connectDB();

  const existingAdmin = await User.findOne({ email: "admin@voltcraft.local" });
  if (existingAdmin) {
    return NextResponse.json({ message: "Seed data already exists" });
  }

  const passwordHash = await bcrypt.hash("TestPass1234!", 10);

  await User.create([
    {
      name: "VoltCraft Admin",
      email: "admin@voltcraft.local",
      passwordHash,
      roles: ["admin"],
    },
    {
      name: "ลูกค้าทดสอบ",
      email: "customer@voltcraft.local",
      passwordHash,
      roles: ["customer"],
    },
  ]);

  const brand = await Brand.create({ name: "VoltCraft Home", slug: "voltcraft-home" });
  const category = await Category.create({ name: "ปลั๊กพ่วง", slug: "power-strips" });

  await Product.create({
    sku: "VC-PS-304",
    name: "ปลั๊กพ่วง 3 ช่อง สาย 3 เมตร",
    slug: "ปลั๊กพ่วง-3-ช่อง-สาย-3-เมตร",
    brandId: brand._id,
    categoryId: category._id,
    price: 490,
    stock: 50,
  });

  return NextResponse.json({ message: "Seeded successfully" }, { status: 201 });
}