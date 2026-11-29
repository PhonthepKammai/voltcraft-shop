import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createSessionToken, setSessionCookie } from "@/lib/auth";
import { getUsersCollection } from "@/lib/db";
import { exchangeCodeForProfile, getGoogleConfig, getRedirectUri, GOOGLE_OAUTH_COOKIE, safeNextPath } from "@/lib/google";

export const dynamic = "force-dynamic";

function fail(origin: string, code: string) {
  const response = NextResponse.redirect(new URL(`/portal/auth?error=${code}`, origin));
  response.cookies.set(GOOGLE_OAUTH_COOKIE, "", { path: "/api/auth/google", maxAge: 0 });
  return response;
}

/** GET /api/auth/google/callback — Google sends the user back here. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = url.origin;
  const config = getGoogleConfig();
  if (!config) return fail(origin, "google_not_configured");
  if (url.searchParams.get("error")) return fail(origin, "google_cancelled");

  const raw = (await cookies()).get(GOOGLE_OAUTH_COOKIE)?.value;
  let saved: { state?: string; nonce?: string; verifier?: string; next?: string } = {};
  try {
    saved = raw ? JSON.parse(raw) : {};
  } catch {
    saved = {};
  }
  const code = url.searchParams.get("code");
  if (!code || !saved.state || !saved.nonce || !saved.verifier || url.searchParams.get("state") !== saved.state) {
    return fail(origin, "google_state");
  }

  let profile;
  try {
    profile = await exchangeCodeForProfile({
      code,
      verifier: saved.verifier,
      nonce: saved.nonce,
      redirectUri: getRedirectUri(request),
      clientId: config.clientId,
      clientSecret: config.clientSecret,
    });
  } catch (error) {
    console.error("[google] sign-in failed", error);
    return fail(origin, "google_failed");
  }

  try {
    const users = await getUsersCollection();
    // Match by Google id first, then by the (Google-verified) email to link an existing account.
    let user = (await users.findOne({ googleId: profile.sub })) ?? (await users.findOne({ email: profile.email }));
    if (user && !user.googleId) {
      await users.updateOne({ _id: user._id }, { $set: { googleId: profile.sub } });
      user = { ...user, googleId: profile.sub };
    }
    if (!user) {
      const doc = {
        name: profile.name,
        email: profile.email,
        googleId: profile.sub,
        roles: ["customer" as const],
        isActive: true,
        createdAt: new Date(),
      };
      const result = await users.insertOne(doc);
      user = { ...doc, _id: result.insertedId };
    }
    if (!user.isActive) return fail(origin, "account_disabled");

    const response = NextResponse.redirect(new URL(safeNextPath(saved.next), origin));
    setSessionCookie(response, await createSessionToken(user));
    response.cookies.set(GOOGLE_OAUTH_COOKIE, "", { path: "/api/auth/google", maxAge: 0 });
    return response;
  } catch (error) {
    console.error("[google] account lookup failed", error);
    return fail(origin, "server_error");
  }
}
