import "server-only";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { jwtVerify, SignJWT } from "jose";
import { ObjectId } from "mongodb";
import { getUsersCollection, type UserDocument } from "./db";

export const SESSION_COOKIE = "voltcraft_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET must be set to at least 32 characters");
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(user: UserDocument & { _id: ObjectId }) {
  return new SignJWT({
    userId: user._id.toString(),
    roles: user.roles,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export function setSessionCookie(response: NextResponse, token: string) {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (typeof payload.userId !== "string" || !ObjectId.isValid(payload.userId)) {
      return null;
    }
    const user = await (await getUsersCollection()).findOne({
      _id: new ObjectId(payload.userId),
    });
    if (!user || !user.isActive) return null;
    return {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      roles: user.roles,
      isActive: user.isActive,
    };
  } catch {
    return null;
  }
}
