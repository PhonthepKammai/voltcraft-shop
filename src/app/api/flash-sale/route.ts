import { NextResponse } from "next/server";
import { getCountersCollection } from "@/lib/db";
import { listProducts } from "@/lib/catalog";
import { flashCounterKey, getFlashRounds } from "@/app/portal/storefront/flashSale";

export const dynamic = "force-dynamic";

/** GET /api/flash-sale — the running round with real sold counts, the next round, and server time. */
export async function GET() {
  const now = new Date();
  let products: Awaited<ReturnType<typeof listProducts>> = [];
  try {
    products = await listProducts();
  } catch (error) {
    console.error("[flash-sale] products unavailable", error);
    return NextResponse.json({ message: "ระบบฐานข้อมูลขัดข้อง" }, { status: 503 });
  }
  const { current, next } = getFlashRounds(now, products);
  let sold: Record<string, number> = {};
  try {
    const counters = await getCountersCollection();
    const keys = current.items.map((i) => flashCounterKey(current.id, i.productId));
    const docs = await counters.find({ key: { $in: keys } }).toArray();
    sold = Object.fromEntries(docs.map((d) => [d.key.split(":")[2], d.seq]));
  } catch (error) {
    // Without the database the sale still shows; sold counts start at 0.
    console.error("[flash-sale] counters unavailable", error);
  }
  return NextResponse.json({
    serverTime: now.toISOString(),
    current: { ...current, items: current.items.map((i) => ({ ...i, sold: sold[i.productId] ?? 0 })) },
    next,
  });
}
