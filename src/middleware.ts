import { NextRequest, NextResponse } from "next/server";

export function middleware(request: NextRequest) {
  const session = request.cookies.get("bb_session")?.value;
  if (!session) return NextResponse.redirect(new URL("/account", request.url));
  return NextResponse.next();
}

export const config = { matcher: ["/dashboard/:path*", "/profile/:path*", "/admin/:path*"] };
