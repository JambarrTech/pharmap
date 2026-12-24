import { asc, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { buildHoursMap } from "./format";

export const placeFields = {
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
  createdBy: schema.places.createdBy,
  createdAt: schema.places.createdAt,
  updatedAt: schema.places.updatedAt,
  lat: sql<number | null>`CASE WHEN ${schema.places.geom} IS NOT NULL THEN ST_Y(${schema.places.geom}) ELSE NULL END`,
  lng: sql<number | null>`CASE WHEN ${schema.places.geom} IS NOT NULL THEN ST_X(${schema.places.geom}) ELSE NULL END`,
};

export const geomPoint = (lat: number, lng: number): string =>
  sql`ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)` as unknown as string;

export async function getHoursMaps(placeId?: number) {
  const db = getDb();
  const q = db.select().from(schema.placeHours);
  const rows = placeId == null ? await q : await q.where(eq(schema.placeHours.placeId, placeId));
  const byPlace = new Map<number, ReturnType<typeof buildHoursMap>>();
  for (const r of rows) {
    let m = byPlace.get(r.placeId);
    if (!m) {
      m = {};
      byPlace.set(r.placeId, m);
    }
    m[r.day] = r.alwaysOpen || (r.openHour == null && r.closeHour == null) ? null : [r.openHour ?? 8, r.closeHour ?? 22];
  }
  return byPlace;
}

export async function getPublishedPlacesWithHours() {
  const db = getDb();
  const [places, maps] = await Promise.all([
    db.select(placeFields).from(schema.places).where(eq(schema.places.status, "published")).orderBy(asc(schema.places.id)),
    getHoursMaps(),
  ]);
  return { places, maps };
}
