import { NextResponse } from "next/server";
import { addressSchema, firstMessage, normalizeDefault, toAccountView } from "@/lib/account";
import { requireAccount } from "@/lib/accountAuth";

type Params = { params: Promise<{ id: string }> };

/** PATCH /api/account/addresses/{id} — edit one address, or `{ isDefault: true }` to make it the default. */
export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;
  const parsed = addressSchema.partial().safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: firstMessage(parsed.error) }, { status: 400 });
  try {
    const ctx = await requireAccount(request);
    if (ctx instanceof NextResponse) return ctx;
    const current = ctx.user.addresses ?? [];
    if (!current.some((a) => a.id === id)) return NextResponse.json({ message: "ไม่พบที่อยู่นี้" }, { status: 404 });
    const edited = current.map((a) => (a.id === id ? { ...a, ...parsed.data, id } : a));
    const addresses = normalizeDefault(edited, parsed.data.isDefault ? id : undefined);
    const updated = await ctx.users.findOneAndUpdate(
      { _id: ctx._id },
      { $set: { addresses, updatedAt: new Date() } },
      { returnDocument: "after" }
    );
    return NextResponse.json(toAccountView(updated ?? ctx.user));
  } catch (error) {
    console.error("[account] edit address failed", error);
    return NextResponse.json({ message: "บันทึกที่อยู่ไม่สำเร็จ" }, { status: 500 });
  }
}

/** DELETE /api/account/addresses/{id} */
export async function DELETE(request: Request, { params }: Params) {
  const { id } = await params;
  try {
    const ctx = await requireAccount(request);
    if (ctx instanceof NextResponse) return ctx;
    const current = ctx.user.addresses ?? [];
    if (!current.some((a) => a.id === id)) return NextResponse.json({ message: "ไม่พบที่อยู่นี้" }, { status: 404 });
    const addresses = normalizeDefault(current.filter((a) => a.id !== id));
    const updated = await ctx.users.findOneAndUpdate(
      { _id: ctx._id },
      { $set: { addresses, updatedAt: new Date() } },
      { returnDocument: "after" }
    );
    return NextResponse.json(toAccountView(updated ?? ctx.user));
  } catch (error) {
    console.error("[account] delete address failed", error);
    return NextResponse.json({ message: "ลบที่อยู่ไม่สำเร็จ" }, { status: 500 });
  }
}
