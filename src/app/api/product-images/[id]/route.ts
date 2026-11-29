import { ObjectId } from "mongodb";
import { getProductImagesCollection } from "@/lib/db";

/** GET /api/product-images/{id} — serves a product photo stored in MongoDB. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!ObjectId.isValid(id)) return new Response("Not found", { status: 404 });
  try {
    const image = await (await getProductImagesCollection()).findOne({ _id: new ObjectId(id) });
    if (!image) return new Response("Not found", { status: 404 });
    return new Response(new Uint8Array(image.data.buffer), {
      headers: {
        "Content-Type": image.contentType,
        // An id always points to the same bytes, so browsers may cache it for long.
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("[product-images] read failed", error);
    return new Response("Error", { status: 500 });
  }
}
