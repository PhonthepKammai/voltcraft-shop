import { NextResponse } from "next/server";
import { Binary, ObjectId } from "mongodb";
import { requireAdmin } from "@/lib/adminProducts";
import { getProductImagesCollection } from "@/lib/db";

export const dynamic = "force-dynamic";

const MAX_BYTES = 1_000_000; // 1 MB (a MongoDB document can hold up to 16 MB)
const TYPES: Record<string, number[]> = {
  "image/png": [0x89, 0x50, 0x4e, 0x47],
  "image/jpeg": [0xff, 0xd8, 0xff],
  "image/webp": [0x52, 0x49, 0x46, 0x46],
};

/**
 * POST /api/admin/product-images (multipart field "file") — stores a product
 * photo in the `productImages` collection and returns its URL. Hosting such as
 * Vercel can't save uploaded files to disk, so the photo lives in MongoDB.
 */
export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if (auth instanceof NextResponse) return auth;

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ message: "กรุณาเลือกไฟล์รูป" }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ message: "รูปต้องมีขนาดไม่เกิน 1 MB" }, { status: 400 });
  const magic = TYPES[file.type];
  const bytes = Buffer.from(await file.arrayBuffer());
  // Check the file's first bytes too, not only the type the browser claims.
  if (!magic || !magic.every((b, i) => bytes[i] === b)) {
    return NextResponse.json({ message: "รองรับเฉพาะไฟล์ PNG, JPG หรือ WEBP" }, { status: 400 });
  }

  try {
    const images = await getProductImagesCollection();
    const result = await images.insertOne({
      contentType: file.type,
      data: new Binary(bytes),
      size: bytes.length,
      uploadedBy: new ObjectId(auth.id),
      createdAt: new Date(),
    });
    return NextResponse.json({ url: `/api/product-images/${result.insertedId.toString()}` }, { status: 201 });
  } catch (error) {
    console.error("[admin/product-images] upload failed", error);
    return NextResponse.json({ message: "อัปโหลดรูปไม่สำเร็จ (ฐานข้อมูลขัดข้อง)" }, { status: 500 });
  }
}
