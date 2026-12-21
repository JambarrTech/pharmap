import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null) as { password?: string } | null;
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return NextResponse.json({ ok: true, mode: "open" });
  if (!body?.password || body.password !== expected) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ ok: true });
}
