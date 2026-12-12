import { NextRequest, NextResponse } from "next/server";

const endpoint = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/botmonchoo-agent`
  : "";

export async function POST(request: NextRequest) {
  const token = request.cookies.get("bm_session")?.value;
  if (!token) return NextResponse.json({ error: "Sign in with your passkey first." }, { status: 401 });
  if (!endpoint) return NextResponse.json({ error: "Supabase URL is not configured." }, { status: 503 });
  const origin = request.headers.get("origin") ?? new URL(request.url).origin;
  try {
    const body = await request.json();
    const result = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, Origin: origin },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const data = await result.json();
    return NextResponse.json(data, { status: result.status });
  } catch {
    return NextResponse.json({ error: "Agent service is unavailable." }, { status: 502 });
  }
}
