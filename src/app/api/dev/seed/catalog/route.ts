// app/api/dev/seed/catalog/route.ts
import { NextResponse } from "next/server";
import mongoose, { Types } from "mongoose";
import { Category } from "@/server/models/catalog/Category";
import { Brand } from "@/server/models/catalog/Brand";
import { Product } from "@/server/models/catalog/Product";
import { mockCategories, mockBrands, mockProducts } from "./seed";

async function connectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 1) return;

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not defined in environment variables");
  }

  await mongoose.connect(uri);
}

export async function POST() {
  // ป้องกันการรันซ้ำบน Production โดยไม่ตั้งใจ
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { ok: false, error: "Seed endpoint is disabled in production" },
      { status: 403 }
    );
  }

  try {
    await connectDatabase();

    await Promise.all([
      Product.deleteMany({}),
      Brand.deleteMany({}),
      Category.deleteMany({}),
    ]);

    const [categories, brands, products] = await Promise.all([
      Category.insertMany(mockCategories),
      Brand.insertMany(mockBrands),
      Product.insertMany(mockProducts),
    ]);

    return NextResponse.json(
      {
        ok: true,
        message: "Seeded catalog data successfully",
        counts: {
          categories: categories.length,
          brands: brands.length,
          products: products.length,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/dev/seed/catalog error:", error);
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Failed to seed catalog",
      },
      { status: 500 }
    );
  }
}