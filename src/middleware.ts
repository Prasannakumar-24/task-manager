import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";
import { COOKIE_NAME, getJwtSecretBytesOrNull } from "@/lib/jwt";

export async function middleware(request: NextRequest) {
  const secret = getJwtSecretBytesOrNull();
  if (!secret) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  try {
    await jwtVerify(token, secret);
    return NextResponse.next();
  } catch {
    return NextResponse.redirect(new URL("/login", request.url));
  }
}

export const config = {
  matcher: ["/dashboard/:path*", "/projects/:path*"],
};
