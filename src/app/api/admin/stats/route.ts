import { NextResponse } from "next/server";
import { and, count, eq, gte, lt, max, sql } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { addDaysIso, dakarDateKey } from "@/lib/time";
import { guardRead } from "@/server/mutation-guard";
import { requireRole } from "@/server/session";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

type CountRow = { type: string; count: number };
type DayRow = { day: string; count: number };
type SearchRow = { query: string; count: number };

export async function GET(req: Request) {
  const limited = await guardRead(req, "admin-stats", 60);
  if (limited) return limited;
  const guard = await requireRole(req, "analytics:read", { type: "analytics" });
  if (guard.response) return guard.response;
  const db = getDb();
  const base = dakarDateKey();
  const end = addDaysIso(base, 7);

  const [pubPlaces, pubPharmacies, activeAnn, lastPub, gardes, pending, auditCount, events7, events30, daily, topPlaces, topSearches, noResult, awa] = await Promise.all([
    db.select({ n: count() }).from(schema.places).where(eq(schema.places.status, "published")),
    db.select({ n: count() }).from(schema.places).where(and(eq(schema.places.status, "published"), eq(schema.places.kind, "ph"))),
    db.select({ n: count() }).from(schema.announcements).where(eq(schema.announcements.status, "active")),
    db.select({ m: max(schema.announcements.updatedAt) }).from(schema.announcements),
    db
      .select({ date: schema.dutySchedule.date, name: schema.places.name })
      .from(schema.dutySchedule)
      .innerJoin(schema.places, eq(schema.dutySchedule.placeId, schema.places.id))
      .where(and(eq(schema.dutySchedule.status, "published"), eq(schema.places.status, "published"), gte(schema.dutySchedule.date, base), lt(schema.dutySchedule.date, end)))
      .orderBy(schema.dutySchedule.date),
    db.select({ n: count() }).from(schema.changeRequests).where(eq(schema.changeRequests.status, "pending")),
    db.select({ n: count() }).from(schema.auditLog),
    db.execute<CountRow>(sql`SELECT type, COUNT(*)::int AS count FROM analytics_events WHERE created_at >= NOW() - INTERVAL '7 days' GROUP BY type ORDER BY count DESC`),
    db.execute<CountRow>(sql`SELECT type, COUNT(*)::int AS count FROM analytics_events WHERE created_at >= NOW() - INTERVAL '30 days' GROUP BY type ORDER BY count DESC`),
    db.execute<DayRow>(sql`SELECT to_char(created_at, 'YYYY-MM-DD') AS day, COUNT(*)::int AS count FROM analytics_events WHERE created_at >= NOW() - INTERVAL '30 days' GROUP BY 1 ORDER BY 1`),
    db.execute<{ name: string; count: number }>(sql`SELECT p.name AS name, COUNT(*)::int AS count FROM analytics_events e JOIN places p ON p.id = e.place_id WHERE e.type IN ('call_click', 'route_click') AND e.created_at >= NOW() - INTERVAL '30 days' GROUP BY p.name ORDER BY count DESC LIMIT 6`),
    db.execute<SearchRow>(sql`SELECT query, COUNT(*)::int AS count FROM analytics_events WHERE type = 'search' AND query IS NOT NULL AND created_at >= NOW() - INTERVAL '30 days' GROUP BY query ORDER BY count DESC LIMIT 8`),
    db.execute<SearchRow>(sql`SELECT query, COUNT(*)::int AS count FROM analytics_events WHERE type = 'search_no_result' AND query IS NOT NULL AND created_at >= NOW() - INTERVAL '30 days' GROUP BY query ORDER BY count DESC LIMIT 8`),
    db.execute<{ awa: number }>(sql`SELECT COUNT(*)::int AS awa FROM analytics_events WHERE type = 'awa_question' AND created_at >= NOW() - INTERVAL '30 days'`),
  ]);

  const covered = new Set(gardes.map((g) => g.date));
  return NextResponse.json(
    {
      generatedAt: new Date().toISOString(),
      places: pubPlaces[0]?.n ?? 0,
      pharmacies: pubPharmacies[0]?.n ?? 0,
      announcements: activeAnn[0]?.n ?? 0,
      todayGarde: gardes.find((g) => g.date === base)?.name ?? null,
      missingDays: 7 - covered.size,
      lastPublication: lastPub[0]?.m ? lastPub[0].m.toISOString() : null,
      pendingRequests: pending[0]?.n ?? 0,
      events7: events7.rows,
      events30: events30.rows,
      daily: daily.rows,
      topPlaces: topPlaces.rows,
      topSearches: topSearches.rows,
      noResult: noResult.rows,
      awaQuestions: awa.rows[0]?.awa ?? 0,
      auditCount: auditCount[0]?.n ?? 0,
    },
    { headers: NO_STORE },
  );
}
