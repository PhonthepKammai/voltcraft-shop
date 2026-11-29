import { NextResponse } from "next/server";
import { ObjectId, type WithId } from "mongodb";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { getOrdersCollection, getReviewsCollection, type ReviewDocument } from "@/lib/db";
import { isCrossSiteRequest } from "@/lib/orders";
import { productExists } from "@/lib/catalog";
import { maskName, REVIEW_COMMENT_MAX, REVIEW_COMMENT_MIN, type ReviewView } from "@/app/portal/storefront/reviews";

export const dynamic = "force-dynamic";

// Product ids are SKUs from the `products` collection; existence is checked against the DB.
const productIdSchema = z.string().trim().min(1).max(64).regex(/^[a-z0-9-]+$/);

function toView(doc: WithId<ReviewDocument>, viewerId?: string): ReviewView {
  return {
    id: doc._id.toString(),
    productId: doc.productId,
    authorName: maskName(doc.authorName),
    rating: doc.rating,
    comment: doc.comment,
    tags: [],
    createdAt: doc.createdAt.toISOString(),
    isSample: false,
    verifiedPurchase: true,
    isMine: viewerId ? doc.userId.toString() === viewerId : false,
  };
}

/** Has this user ordered the product? Only buyers may review. */
async function hasPurchased(userId: string, productId: string) {
  const orders = await getOrdersCollection();
  const order = await orders.findOne({ userId: new ObjectId(userId), "items.productId": productId });
  return Boolean(order);
}

/**
 * GET /api/reviews                 -> { summary: { [productId]: { count, sum } } } (real reviews only)
 * GET /api/reviews?productId=xxx   -> { reviews, viewer } for one product
 */
export async function GET(request: Request) {
  const productId = new URL(request.url).searchParams.get("productId");

  try {
    const reviews = await getReviewsCollection();

    if (!productId) {
      const docs = await reviews.find({}, { projection: { productId: 1, rating: 1 } }).toArray();
      const summary: Record<string, { count: number; sum: number }> = {};
      for (const d of docs) {
        const entry = (summary[d.productId] ??= { count: 0, sum: 0 });
        entry.count++;
        entry.sum += d.rating;
      }
      return NextResponse.json({ summary });
    }

    if (!productIdSchema.safeParse(productId).success || !(await productExists(productId!))) {
      return NextResponse.json({ message: "ไม่พบสินค้านี้" }, { status: 404 });
    }

    const user = await getCurrentUser();
    const docs = await reviews.find({ productId }).sort({ createdAt: -1 }).limit(100).toArray();
    const purchased = user ? await hasPurchased(user.id, productId) : false;
    return NextResponse.json({
      reviews: docs.map((d) => toView(d, user?.id)),
      viewer: { signedIn: Boolean(user), hasPurchased: purchased },
    });
  } catch (error) {
    console.error("[reviews] read failed", error);
    return NextResponse.json({ message: "โหลดรีวิวไม่สำเร็จ" }, { status: 500 });
  }
}

const createSchema = z.object({
  productId: productIdSchema,
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(REVIEW_COMMENT_MIN).max(REVIEW_COMMENT_MAX),
});

/** POST /api/reviews — signed-in buyers only; posting again updates the same review. */
export async function POST(request: Request) {
  if (isCrossSiteRequest(request)) {
    return NextResponse.json({ message: "คำขอไม่ถูกต้อง" }, { status: 403 });
  }
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "กรุณาเข้าสู่ระบบก่อนเขียนรีวิว" }, { status: 401 });

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { message: `กรุณาให้คะแนน 1–5 ดาว และเขียนความคิดเห็น ${REVIEW_COMMENT_MIN}–${REVIEW_COMMENT_MAX} ตัวอักษร` },
      { status: 400 }
    );
  }
  const { productId, rating, comment } = parsed.data;

  try {
    if (!(await hasPurchased(user.id, productId))) {
      return NextResponse.json({ message: "รีวิวได้เฉพาะสินค้าที่คุณเคยสั่งซื้อ" }, { status: 403 });
    }
    const reviews = await getReviewsCollection();
    const userId = new ObjectId(user.id);
    const now = new Date();
    const existing = await reviews.findOne({ productId, userId });
    if (existing) {
      await reviews.updateOne({ _id: existing._id }, { $set: { rating, comment, authorName: user.name, updatedAt: now } });
    } else {
      await reviews.insertOne({ productId, userId, authorName: user.name, rating, comment, createdAt: now, updatedAt: now });
    }
    const saved = await reviews.findOne({ productId, userId });
    return NextResponse.json({ review: saved ? toView(saved, user.id) : null }, { status: existing ? 200 : 201 });
  } catch (error) {
    console.error("[reviews] save failed", error);
    return NextResponse.json({ message: "บันทึกรีวิวไม่สำเร็จ กรุณาลองใหม่" }, { status: 500 });
  }
}
