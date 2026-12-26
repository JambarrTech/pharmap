import { NextResponse } from "next/server";
import { getBootstrap } from "@/lib/bootstrap";
import { guardRead } from "@/server/mutation-guard";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const limited = await guardRead(req, "bootstrap-read", 120);
  if (limited) return limited;
  try {
    const data = await getBootstrap();
    return NextResponse.json(data, { headers: { "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300" } });
  } catch {
    return NextResponse.json({ error: "service_unavailable" }, { status: 503, headers: { "Retry-After": "30", "Cache-Control": "no-store" } });
  }
}
