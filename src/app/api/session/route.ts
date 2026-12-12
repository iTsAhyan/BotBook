import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  const { accessToken } = await request.json();
  if (typeof accessToken !== "string" || accessToken.length < 40 || accessToken.length > 5000) {
    return NextResponse.json({ error: "Invalid session token" }, { status: 400 });
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set("bb_session", accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 60 * 60,
  });
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set("bb_session", "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 0 });
  return response;
}
