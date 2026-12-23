import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const TYPES = new Set([
  "screen_view",
  "call_click",
  "route_click",
  "whatsapp_share",
  "search",
  "search_no_result",
  "awa_question",
]);

type Body = {
  type?: string;
  path?: string;
  placeId?: number;
  query?: string;
  metadata?: unknown;
};

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Body | null;
  if (!body?.type || !TYPES.has(body.type)) {
    return NextResponse.json({ error: "invalid type" }, { status: 400 });
  }

  const path = typeof body.path === "string" ? body.path.slice(0, 200) : null;
  const query = typeof body.query === "string" ? body.query.slice(0, 200) : null;
  const placeId = Number.isInteger(body.placeId) ? body.placeId : null;
  let metadata: string | null = null;
  if (body.metadata !== undefined) {
    try {
      metadata = JSON.stringify(body.metadata).slice(0, 2000);
    } catch {
      metadata = null;
    }
  }

  try {
    await prisma.$executeRaw`
      INSERT INTO "analytics_events" ("type", "path", "place_id", "query", "metadata", "created_at")
      VALUES (${body.type}, ${path}, ${placeId}, ${query}, ${metadata}::jsonb, NOW())
    `;
  } catch {
    // La mesure ne doit jamais casser l'expérience publique.
  }
  return new NextResponse(null, { status: 204 });
}
