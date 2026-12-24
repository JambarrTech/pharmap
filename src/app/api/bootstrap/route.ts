import { NextResponse } from "next/server";
import { getBootstrap } from "@/lib/bootstrap";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getBootstrap();
    return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "service_unavailable" }, { status: 503, headers: { "Retry-After": "30", "Cache-Control": "no-store" } });
  }
}
