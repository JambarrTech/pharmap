import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

function startOfTodayUtc() {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

export async function GET(req: Request) {
  const auth = requireAdmin(req);
  if (auth) return auth;

  const base = startOfTodayUtc();
  const end = new Date(base.getTime() + 7 * 86400000);
  const todayKey = base.toISOString().slice(0, 10);

  const [places, pharmacies, announcements, gardes] = await Promise.all([
    prisma.place.count({ where: { active: true } }),
    prisma.place.count({ where: { active: true, kind: "PHARMACY" } }),
    prisma.announcement.count({ where: { active: true } }),
    prisma.garde.findMany({ where: { date: { gte: base, lt: end } }, include: { place: true }, orderBy: { date: "asc" } }),
  ]);

  const lastPublicationAgg = await prisma.announcement.aggregate({ _max: { updatedAt: true } });
  const lastPublication = lastPublicationAgg._max.updatedAt ? lastPublicationAgg._max.updatedAt.toISOString() : null;

  const covered = new Set(gardes.map((g) => g.date.toISOString().slice(0, 10)));
  const missingDays = 7 - covered.size;
  const todayGarde = gardes.find((g) => g.date.toISOString().slice(0, 10) === todayKey)?.place?.name ?? null;

  const events7 = await prisma.$queryRaw<{ type: string; count: number }[]>`
    SELECT "type", COUNT(*)::int AS count FROM "analytics_events"
    WHERE "created_at" >= NOW() - INTERVAL '7 days'
    GROUP BY "type" ORDER BY count DESC
  `;
  const events30 = await prisma.$queryRaw<{ type: string; count: number }[]>`
    SELECT "type", COUNT(*)::int AS count FROM "analytics_events"
    WHERE "created_at" >= NOW() - INTERVAL '30 days'
    GROUP BY "type" ORDER BY count DESC
  `;
  const daily = await prisma.$queryRaw<{ day: string; count: number }[]>`
    SELECT to_char("created_at", 'YYYY-MM-DD') AS day, COUNT(*)::int AS count FROM "analytics_events"
    WHERE "created_at" >= NOW() - INTERVAL '30 days'
    GROUP BY 1 ORDER BY 1
  `;
  const topPlaces = await prisma.$queryRaw<{ name: string; count: number }[]>`
    SELECT p."name" AS name, COUNT(*)::int AS count
    FROM "analytics_events" e JOIN "places" p ON p."id" = e."place_id"
    WHERE e."type" IN ('call_click', 'route_click') AND e."created_at" >= NOW() - INTERVAL '30 days'
    GROUP BY p."name" ORDER BY count DESC LIMIT 6
  `;
  const topSearches = await prisma.$queryRaw<{ query: string; count: number }[]>`
    SELECT "query", COUNT(*)::int AS count FROM "analytics_events"
    WHERE "type" = 'search' AND "query" IS NOT NULL AND "created_at" >= NOW() - INTERVAL '30 days'
    GROUP BY "query" ORDER BY count DESC LIMIT 8
  `;
  const noResult = await prisma.$queryRaw<{ query: string; count: number }[]>`
    SELECT "query", COUNT(*)::int AS count FROM "analytics_events"
    WHERE "type" = 'search_no_result' AND "query" IS NOT NULL AND "created_at" >= NOW() - INTERVAL '30 days'
    GROUP BY "query" ORDER BY count DESC LIMIT 8
  `;
  const [{ awa }] = await prisma.$queryRaw<{ awa: number }[]>`
    SELECT COUNT(*)::int AS awa FROM "analytics_events" WHERE "type" = 'awa_question' AND "created_at" >= NOW() - INTERVAL '30 days'
  `;
  const [{ total: auditCount }] = await prisma.$queryRaw<{ total: number }[]>`
    SELECT COUNT(*)::int AS total FROM "audit_log"
  `;
  const [{ count: pendingRequests }] = await prisma.$queryRaw<{ count: number }[]>`
    SELECT COUNT(*)::int AS count FROM "change_requests" WHERE "status" = 'pending'
  `;

  return NextResponse.json({
    generatedAt: new Date().toISOString(),
    places,
    pharmacies,
    announcements,
    todayGarde,
    missingDays,
    lastPublication,
    pendingRequests,
    events7,
    events30,
    daily,
    topPlaces,
    topSearches,
    noResult,
    awaQuestions: awa,
    auditCount,
  });
}
