import { unstable_cache } from "next/cache";
import { asc, eq, and, gte, lt, lte, isNull, or, sql } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { announcementToUi, buildHoursMap, placeToUi } from "@/lib/format";
import { addDaysIso, dakarDateKey, dakarHour, dayOfWeekIso } from "@/lib/time";
import type { Announcement, IndexedPlace } from "@/lib/types";

export type BootstrapData = {
  places: IndexedPlace[];
  announcements: Announcement[];
  gardes: (number | null)[];
  serverHour: number;
  serverDate: string;
  emergencyNumbers: { label: string; number: string; icon: string }[];
};

const cachedBootstrap = unstable_cache(
  async (): Promise<BootstrapData> => {
  const db = getDb();
  const base = dakarDateKey();
  const end = addDaysIso(base, 7);
  const todayDay = dayOfWeekIso(base);

  const [placeRows, hoursRows, annRows, dutyRows, emergencyRows] = await Promise.all([
    db
      .select({
        id: schema.places.id,
        name: schema.places.name,
        kind: schema.places.kind,
        district: schema.places.district,
        phone: schema.places.phone,
        address: schema.places.address,
        services: schema.places.services,
        mapX: schema.places.mapX,
        mapY: schema.places.mapY,
        distanceM: schema.places.distanceM,
        status: schema.places.status,
        lat: sql<number | null>`CASE WHEN ${schema.places.geom} IS NOT NULL THEN ST_Y(${schema.places.geom}) ELSE NULL END`,
        lng: sql<number | null>`CASE WHEN ${schema.places.geom} IS NOT NULL THEN ST_X(${schema.places.geom}) ELSE NULL END`,
      })
      .from(schema.places)
      .where(eq(schema.places.status, "published"))
      .orderBy(asc(schema.places.id)),
    db.select().from(schema.placeHours),
    db
      .select()
      .from(schema.announcements)
      .where(
        and(
          eq(schema.announcements.status, "active"),
          or(isNull(schema.announcements.startsAt), lte(schema.announcements.startsAt, new Date())),
          or(isNull(schema.announcements.endsAt), gte(schema.announcements.endsAt, new Date())),
        ),
      )
      .orderBy(asc(schema.announcements.sortOrder), asc(schema.announcements.id)),
    db
      .select()
      .from(schema.dutySchedule)
      .where(
        and(
          eq(schema.dutySchedule.status, "published"),
          gte(schema.dutySchedule.date, base),
          lt(schema.dutySchedule.date, end),
        ),
      )
      .orderBy(asc(schema.dutySchedule.date)),
    db
      .select()
      .from(schema.emergencyNumbers)
      .where(eq(schema.emergencyNumbers.active, true))
      .orderBy(asc(schema.emergencyNumbers.sortOrder), asc(schema.emergencyNumbers.id)),
  ]);

  const hoursByPlace = new Map<number, ReturnType<typeof buildHoursMap>>();
  for (const r of hoursRows) {
    let m = hoursByPlace.get(r.placeId);
    if (!m) {
      m = {};
      hoursByPlace.set(r.placeId, m);
    }
    m[r.day] = r.alwaysOpen || (r.openHour == null && r.closeHour == null) ? null : [r.openHour ?? 8, r.closeHour ?? 22];
  }

  const publishedIds = new Set(placeRows.map((p) => p.id));
  const places = placeRows.map((p) => placeToUi(p, hoursByPlace.get(p.id) ?? {}, todayDay));
  const dutyByDate = new Map(dutyRows.map((d) => [d.date, publishedIds.has(d.placeId) ? d.placeId : null]));
  const gardes = Array.from({ length: 7 }, (_, i) => dutyByDate.get(addDaysIso(base, i)) ?? null);

  return {
    places,
    announcements: annRows.map(announcementToUi),
    gardes,
    serverHour: dakarHour(),
    serverDate: base,
    emergencyNumbers: emergencyRows.map((e) => ({ label: e.label, number: e.number, icon: e.icon })),
  };
  },
  ["public-bootstrap"],
  { tags: ["bootstrap"], revalidate: 60 },
);

export function getBootstrap(): Promise<BootstrapData> {
  return cachedBootstrap();
}
