import { NextRequest, NextResponse } from "next/server";
import {
  AuthError,
  COOKIE_NAME,
  createSessionForUser,
  verifyMagicLink,
} from "@/lib/auth";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");

  if (!token) {
    return NextResponse.redirect(new URL("/login?error=missing-link", request.url));
  }

  const payload = verifyMagicLink(token);
  if (!payload) {
    return NextResponse.redirect(new URL("/login?error=expired-link", request.url));
  }

  try {
    const { token: sessionToken, redirectTo } = await createSessionForUser(
      payload.userId
    );

    const response = NextResponse.redirect(new URL(redirectTo, request.url));
    response.cookies.set(COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
    return response;
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.redirect(
        new URL(`/login?error=${encodeURIComponent(e.message)}`, request.url)
      );
    }
    return NextResponse.redirect(new URL("/login?error=login-failed", request.url));
  }
}
