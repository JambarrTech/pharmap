import { NextResponse } from "next/server";
import { getDb, schema } from "@/server/db";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { intIn, isRecord, readJsonBody } from "@/lib/validate";
import { assertSameOrigin } from "@/server/request-security";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

const TYPES = new Set([
  "screen_view",
  "call_click",
  "route_click",
  "whatsapp_share",
  "search",
  "search_no_result",
  "awa_question",
]);

export async function POST(req: Request) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;
  const lim = await rateLimit(`events:${clientIp(req)}`, 60, 60_000);
  if (!lim.ok) return new NextResponse(null, { status: 429, headers: { ...NO_STORE, "Retry-After": String(lim.retryAfter) } });
  const body = await readJsonBody(req, 4096);
  if (!isRecord(body) || typeof body.type !== "string" || !TYPES.has(body.type)) {
    return NextResponse.json({ error: "invalid type" }, { status: 400, headers: NO_STORE });
  }
  const eventType = body.type as (typeof schema.analyticsEventEnum.enumValues)[number];
  const path = typeof body.path === "string" ? body.path.slice(0, 200) : null;
  const query = typeof body.query === "string" ? body.query.slice(0, 200) : null;
  const placeId = intIn(body.placeId, 1, 1_000_000) ? body.placeId : null;
  let metadata: unknown = null;
  if (body.metadata !== undefined) {
    try {
      metadata = JSON.parse(JSON.stringify(body.metadata).slice(0, 2000));
    } catch {
      metadata = null;
    }
  }
  try {
    await getDb().insert(schema.analyticsEvents).values({
      type: eventType,
      path,
      placeId,
      query,
      metadata: metadata as never,
    });
  } catch {
    return new NextResponse(null, { status: 204, headers: NO_STORE });
  }
  return new NextResponse(null, { status: 204, headers: NO_STORE });
}
