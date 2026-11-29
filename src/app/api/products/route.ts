import { NextResponse } from "next/server";
import { listCategories, listProducts } from "@/lib/catalog";

export const dynamic = "force-dynamic";

/** GET /api/products — products customers can see, read from MongoDB. */
export async function GET() {
  try {
    const [products, categories] = await Promise.all([listProducts(), listCategories()]);
    return NextResponse.json({ products, categories });
  } catch (error) {
    console.error("[products] list failed", error);
    return NextResponse.json({ message: "โหลดสินค้าไม่สำเร็จ (ฐานข้อมูลขัดข้อง)" }, { status: 500 });
  }
}
