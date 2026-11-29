import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { addressSchema, firstMessage, MAX_ADDRESSES, normalizeDefault, toAccountView } from "@/lib/account";
import { requireAccount } from "@/lib/accountAuth";

/** POST /api/account/addresses — add an address to `users.addresses` (embedded). */
export async function POST(request: Request) {
  const parsed = addressSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: firstMessage(parsed.error) }, { status: 400 });
  try {
    const ctx = await requireAccount(request);
    if (ctx instanceof NextResponse) return ctx;
    const current = ctx.user.addresses ?? [];
    if (current.length >= MAX_ADDRESSES) {
      return NextResponse.json({ message: `บันทึกที่อยู่ได้สูงสุด ${MAX_ADDRESSES} แห่ง` }, { status: 400 });
    }
    const address = { ...parsed.data, id: new ObjectId().toHexString() };
    const addresses = normalizeDefault([...current, address], address.isDefault || current.length === 0 ? address.id : undefined);
    const updated = await ctx.users.findOneAndUpdate(
      { _id: ctx._id },
      { $set: { addresses, updatedAt: new Date() } },
      { returnDocument: "after" }
    );
    return NextResponse.json(toAccountView(updated ?? ctx.user), { status: 201 });
  } catch (error) {
    console.error("[account] add address failed", error);
    return NextResponse.json({ message: "บันทึกที่อยู่ไม่สำเร็จ" }, { status: 500 });
  }
}
