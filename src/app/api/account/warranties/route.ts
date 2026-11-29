import { NextResponse } from "next/server";
import { requireAccount } from "@/lib/accountAuth";
import { listWarranties } from "@/lib/warranties";

export const dynamic = "force-dynamic";

/** GET /api/account/warranties — warranties for products in the user's own orders. */
export async function GET(request: Request) {
  try {
    const ctx = await requireAccount(request);
    if (ctx instanceof NextResponse) return ctx;
    return NextResponse.json({ warranties: await listWarranties(ctx._id) });
  } catch (error) {
    console.error("[account] warranties failed", error);
    return NextResponse.json({ message: "โหลดข้อมูลการรับประกันไม่สำเร็จ" }, { status: 500 });
  }
}
