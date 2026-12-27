import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { auditValues, type AuditInput } from "@/lib/audit";
import { placeToUi } from "@/lib/format";
import { clientIp } from "@/lib/ratelimit";
import { geomPoint, getHoursMaps, placeFields } from "@/lib/queries";
import { dakarDateKey, dayOfWeekIso } from "@/lib/time";
import { isKind, isPhone, isRecord, intIn, numIn, readJsonBody, strLen } from "@/lib/validate";
import { sendAdminAlert } from "@/server/email-alerts";
import { guardMutation, guardRead, invalidatePublicCache } from "@/server/mutation-guard";
import { requireRole } from "@/server/session";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(req: Request) {
  const limited = await guardRead(req, "places-read");
  if (limited) return limited;
  const { searchParams } = new URL(req.url);
  const all = searchParams.get("all") === "1";
  if (all) {
    const guard = await requireRole(req, "place:write", { type: "place" });
    if (guard.response) return guard.response;
  }
  const db = getDb();
  const [places, maps] = await Promise.all([
    db
      .select(placeFields)
      .from(schema.places)
      .where(all ? undefined : eq(schema.places.status, "published"))
      .orderBy(asc(schema.places.id)),
    getHoursMaps(),
  ]);
  const day = dayOfWeekIso(dakarDateKey());
  return NextResponse.json({ places: places.map((p) => placeToUi(p, maps.get(p.id) ?? {}, day)) }, { headers: NO_STORE });
}

type PlaceInput = {
  name: string;
  kind: "ph" | "cs" | "ho";
  district: string;
  phone: string;
  mapX: number;
  mapY: number;
  distanceM: number;
  services: string;
  openHour: number | null;
  closeHour: number | null;
  alwaysOpen: boolean;
  lat: number | null;
  lng: number | null;
  status: "published" | "draft" | "archived";
};

function parsePlace(body: unknown, partial: false): PlaceInput | null;
function parsePlace(body: unknown, partial: true): Partial<PlaceInput> | null;
function parsePlace(body: unknown, partial: boolean): Partial<PlaceInput> | null {
  if (!isRecord(body)) return null;
  const out: Partial<PlaceInput> = {};
  if (!partial || body.name !== undefined) {
    if (!strLen(body.name, 2, 120)) return null;
    out.name = (body.name as string).trim();
  }
  if (!partial || body.kind !== undefined) {
    if (!isKind(body.kind)) return null;
    out.kind = body.kind;
  }
  if (!partial || body.district !== undefined) {
    if (!strLen(body.district, 2, 120)) return null;
    out.district = (body.district as string).trim();
  }
  if (!partial || body.phone !== undefined) {
    if (!isPhone(body.phone)) return null;
    out.phone = (body.phone as string).trim();
  }
  if (body.mapX !== undefined || !partial) {
    const v = body.mapX ?? 50;
    if (!numIn(v, 0, 100)) return null;
    out.mapX = v;
  }
  if (body.mapY !== undefined || !partial) {
    const v = body.mapY ?? 50;
    if (!numIn(v, 0, 100)) return null;
    out.mapY = v;
  }
  if (body.distanceM !== undefined || !partial) {
    const v = body.distanceM ?? 0;
    if (!numIn(v, 0, 100000)) return null;
    out.distanceM = Math.round(v);
  }
  if (body.services !== undefined || !partial) {
    const v = body.services ?? "";
    if (typeof v !== "string" || v.length > 500) return null;
    out.services = v.trim();
  }
  const alwaysOpen = body.alwaysOpen;
  if (alwaysOpen !== undefined && typeof alwaysOpen !== "boolean") return null;
  if (body.openHour !== undefined || !partial) {
    const v = body.openHour ?? null;
    if (v !== null && !intIn(v, 0, 23)) return null;
    out.openHour = alwaysOpen ? null : v;
  }
  if (body.closeHour !== undefined || !partial) {
    const v = body.closeHour ?? null;
    if (v !== null && !intIn(v, 0, 24)) return null;
    out.closeHour = alwaysOpen ? null : v;
  }
  if (alwaysOpen !== undefined || !partial) out.alwaysOpen = Boolean(alwaysOpen);
  if (body.lat !== undefined) {
    if (body.lat !== null && !numIn(body.lat, -90, 90)) return null;
    out.lat = body.lat as number | null;
  }
  if (body.lng !== undefined) {
    if (body.lng !== null && !numIn(body.lng, -180, 180)) return null;
    out.lng = body.lng as number | null;
  }
  if (body.status !== undefined) {
    if (body.status !== "published" && body.status !== "draft" && body.status !== "archived") return null;
    out.status = body.status;
  }
  return out;
}

export async function POST(req: Request) {
  const limited = await guardMutation(req, "places-write");
  if (limited) return limited;
  const guard = await requireRole(req, "place:write", { type: "place" });
  if (guard.response) return guard.response;

  const data = parsePlace(await readJsonBody(req), false);
  if (!data) return NextResponse.json({ error: "invalid body" }, { status: 400, headers: NO_STORE });

  const db = getDb();
  const day = dayOfWeekIso(dakarDateKey());
  let alert: AuditInput | null = null;
  const created = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(schema.places)
      .values({
        name: data.name!,
        kind: data.kind!,
        district: data.district!,
        phone: data.phone!,
        mapX: data.mapX!,
        mapY: data.mapY!,
        distanceM: data.distanceM!,
        services: data.services!,
        status: data.status ?? "published",
        createdBy: guard.user.id,
        geom: data.lat != null && data.lng != null ? geomPoint(data.lat, data.lng) : null,
      })
      .returning(placeFields);
    await tx.insert(schema.placeHours).values(
      Array.from({ length: 7 }, (_, d) => ({
        placeId: row.id,
        day: d,
        openHour: data.alwaysOpen ? null : (data.openHour ?? 8),
        closeHour: data.alwaysOpen ? null : (data.closeHour ?? 22),
        alwaysOpen: Boolean(data.alwaysOpen),
      })),
    );
    alert = { action: "create", tableName: "place", recordId: row.id, after: row, userId: guard.user.id, ip: clientIp(req) };
    await tx.insert(schema.auditLog).values(auditValues(alert));
    return row;
  });
  if (alert) await sendAdminAlert(alert);
  invalidatePublicCache();
  return NextResponse.json({ place: placeToUi(created, {}, day) }, { status: 201, headers: NO_STORE });
}
