import "server-only";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getCurrentUser } from "./auth";
import { getUsersCollection } from "./db";
import { isCrossSiteRequest } from "./orders";

/** Loads the signed-in user's own document, or returns a response to send instead. */
export async function requireAccount(request: Request) {
  if (request.method !== "GET" && isCrossSiteRequest(request)) {
    return NextResponse.json({ message: "คำขอไม่ถูกต้อง" }, { status: 403 });
  }
  const session = await getCurrentUser();
  if (!session) return NextResponse.json({ message: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
  const users = await getUsersCollection();
  const _id = new ObjectId(session.id);
  const user = await users.findOne({ _id });
  if (!user) return NextResponse.json({ message: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
  return { users, user, _id };
}
