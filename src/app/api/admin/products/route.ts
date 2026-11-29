import { NextResponse } from "next/server";
import { requireAdmin, createProductSchema, firstIssue, toAdminView } from "@/lib/adminProducts";
import { getCategoriesCollection, getProductsCollection, type ProductDocument } from "@/lib/db";
import { isDuplicateKeyError } from "@/lib/orders";

export const dynamic = "force-dynamic";

/** GET /api/admin/products — every product (including hidden) and the categories. Admin only. */
export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (auth instanceof NextResponse) return auth;
  try {
    const [products, categories] = await Promise.all([
      (await getProductsCollection()).find().sort({ sku: 1 }).toArray(),
      (await getCategoriesCollection()).find().sort({ sortOrder: 1 }).toArray(),
    ]);
    const byId = new Map(categories.map((c) => [c._id.toString(), c]));
    return NextResponse.json({
      products: products.map((p) => toAdminView(p, byId)),
      categories: categories.map((c) => ({ slug: c.slug, name: c.name })),
    });
  } catch (error) {
    console.error("[admin/products] list failed", error);
    return NextResponse.json({ message: "โหลดรายการสินค้าไม่สำเร็จ (ฐานข้อมูลขัดข้อง)" }, { status: 500 });
  }
}

/** POST /api/admin/products — add a product. Admin only. */
export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if (auth instanceof NextResponse) return auth;

  const parsed = createProductSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: firstIssue(parsed.error) }, { status: 400 });
  const input = parsed.data;

  try {
    const categories = await getCategoriesCollection();
    const category = await categories.findOne({ slug: input.category });
    if (!category) return NextResponse.json({ message: "ไม่พบหมวดหมู่นี้" }, { status: 400 });

    const now = new Date();
    const doc: ProductDocument = {
      sku: input.sku,
      name: input.name,
      modelCode: input.modelCode,
      categoryId: category._id,
      price: input.price,
      originalPrice: Math.max(input.originalPrice, input.price),
      stock: input.stock,
      status: input.status,
      images: input.image ? [input.image] : [],
      description: input.description,
      ratingAvg: 0,
      ratingCount: 0,
      badges: { tech: input.badges.tech, service: input.badges.service || "Direct Warranty" },
      specs: {
        ...input.specs,
        noiseLevelDb: 0,
        cordLengthM: 0,
        circuitBreaker: "-",
        dimensions: "-",
      },
      createdAt: now,
      updatedAt: now,
    };
    const products = await getProductsCollection();
    const result = await products.insertOne(doc);
    const byId = new Map([[category._id.toString(), category]]);
    return NextResponse.json({ product: toAdminView({ ...doc, _id: result.insertedId }, byId) }, { status: 201 });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return NextResponse.json({ message: "มี SKU นี้อยู่แล้ว กรุณาใช้รหัสอื่น" }, { status: 409 });
    }
    console.error("[admin/products] create failed", error);
    return NextResponse.json({ message: "บันทึกสินค้าไม่สำเร็จ (ฐานข้อมูลขัดข้อง)" }, { status: 500 });
  }
}
