import { NextResponse } from "next/server";
import { firstIssue, requireAdmin, toAdminView, updateProductSchema } from "@/lib/adminProducts";
import { getCategoriesCollection, getProductImagesCollection, getProductsCollection, type ProductDocument } from "@/lib/db";
import { ObjectId } from "mongodb";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ sku: string }> };

/** PATCH /api/admin/products/{sku} — change any fields (price, stock, status, …). Admin only. */
export async function PATCH(request: Request, { params }: Params) {
  const auth = await requireAdmin(request);
  if (auth instanceof NextResponse) return auth;
  const { sku } = await params;

  const parsed = updateProductSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: firstIssue(parsed.error) }, { status: 400 });
  const input = parsed.data;

  try {
    const products = await getProductsCollection();
    const current = await products.findOne({ sku });
    if (!current) return NextResponse.json({ message: "ไม่พบสินค้านี้" }, { status: 404 });

    // Build a $set with dotted paths, so a quick stock edit doesn't touch other fields.
    const set: Record<string, unknown> = { updatedAt: new Date() };
    for (const key of ["name", "modelCode", "price", "stock", "status", "description"] as const) {
      if (input[key] !== undefined) set[key] = input[key];
    }
    if (input.image !== undefined) set.images = input.image ? [input.image] : [];
    for (const [key, value] of Object.entries(input.badges ?? {})) set[`badges.${key}`] = value;
    for (const [key, value] of Object.entries(input.specs ?? {})) set[`specs.${key}`] = value;
    if (input.category !== undefined) {
      const category = await (await getCategoriesCollection()).findOne({ slug: input.category });
      if (!category) return NextResponse.json({ message: "ไม่พบหมวดหมู่นี้" }, { status: 400 });
      set.categoryId = category._id;
    }
    // The "before" price is never below the selling price.
    const price = input.price ?? current.price;
    if (input.originalPrice !== undefined || input.price !== undefined) {
      set.originalPrice = Math.max(input.originalPrice ?? current.originalPrice, price);
    }

    const updated = await products.findOneAndUpdate({ sku }, { $set: set as Partial<ProductDocument> }, { returnDocument: "after" });
    if (!updated) return NextResponse.json({ message: "ไม่พบสินค้านี้" }, { status: 404 });
    const categories = await (await getCategoriesCollection()).find().toArray();
    return NextResponse.json({ product: toAdminView(updated, new Map(categories.map((c) => [c._id.toString(), c]))) });
  } catch (error) {
    console.error("[admin/products] update failed", error);
    return NextResponse.json({ message: "บันทึกการแก้ไขไม่สำเร็จ (ฐานข้อมูลขัดข้อง)" }, { status: 500 });
  }
}

/**
 * DELETE /api/admin/products/{sku} — removes the product from `products`.
 * Orders keep their own copy of name/price (embedded), so past orders still show.
 */
export async function DELETE(request: Request, { params }: Params) {
  const auth = await requireAdmin(request);
  if (auth instanceof NextResponse) return auth;
  const { sku } = await params;
  try {
    const products = await getProductsCollection();
    const deleted = await products.findOneAndDelete({ sku });
    if (!deleted) return NextResponse.json({ message: "ไม่พบสินค้านี้" }, { status: 404 });
    // Remove an uploaded photo that only this product used.
    const match = deleted.images?.[0]?.match(/^\/api\/product-images\/([a-f0-9]{24})$/);
    if (match && !(await products.findOne({ images: deleted.images[0] }, { projection: { _id: 1 } }))) {
      await (await getProductImagesCollection()).deleteOne({ _id: new ObjectId(match[1]) });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[admin/products] delete failed", error);
    return NextResponse.json({ message: "ลบสินค้าไม่สำเร็จ (ฐานข้อมูลขัดข้อง)" }, { status: 500 });
  }
}
