import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { auditValues, type AuditInput } from "@/lib/audit";
import { placeToUi } from "@/lib/format";
import { clientIp } from "@/lib/ratelimit";
import { geomPoint, getHoursMaps, placeFields } from "@/lib/queries";
import { dakarDateKey, dayOfWeekIso } from "@/lib/time";
import { isRecord, parseId, readJsonBody } from "@/lib/validate";
import { can } from "@/server/authz";
import { sendAdminAlert } from "@/server/email-alerts";
import { guardMutation, guardRead, invalidatePublicCache } from "@/server/mutation-guard";
import { getAuth, requireRole } from "@/server/session";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };
const PRIVILEGED_FIELDS = ["kind", "mapX", "mapY", "distanceM", "lat", "lng", "active", "status"] as const;

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const limited = await guardRead(req, "places-read");
  if (limited) return limited;
  const { id } = await params;
  const n = parseId(id);
  if (n == null) return NextResponse.json({ error: "invalid id" }, { status: 400, headers: NO_STORE });
  const db = getDb();
  const [row] = await db.select(placeFields).from(schema.places).where(eq(schema.places.id, n)).limit(1);
  if (!row || row.status !== "published") {
    const guard = await requireRole(req, "place:read", { type: "place", placeId: n });
    if (guard.response) return guard.response;
    if (guard.user.role === "pharmacien" && guard.user.placeId !== n) {
      return NextResponse.json({ error: "forbidden" }, { status: 403, headers: NO_STORE });
    }
  }
  const maps = await getHoursMaps(n);
  return NextResponse.json({ place: placeToUi(row, maps.get(n) ?? {}, dayOfWeekIso(dakarDateKey())) }, { headers: NO_STORE });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const limited = await guardMutation(req, "places-write");
  if (limited) return limited;
  const { id } = await params;
  const n = parseId(id);
  if (n == null) return NextResponse.json({ error: "invalid id" }, { status: 400, headers: NO_STORE });
  const user = await getAuth(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: NO_STORE });
  const canWrite = can(user, "place:write", { type: "place", placeId: n });
  const ownOnly = !canWrite && can(user, "place:update_own", { type: "place", placeId: n });
  if (!canWrite && !ownOnly) return NextResponse.json({ error: "forbidden" }, { status: 403, headers: NO_STORE });
  const body = await readJsonBody(req);
  if (!isRecord(body)) return NextResponse.json({ error: "invalid body" }, { status: 400, headers: NO_STORE });
  if (ownOnly && PRIVILEGED_FIELDS.some((f) => body[f] !== undefined)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403, headers: NO_STORE });
  }

  const db = getDb();
  const [before] = await db.select(placeFields).from(schema.places).where(eq(schema.places.id, n)).limit(1);
  if (!before) return NextResponse.json({ error: "not found" }, { status: 404, headers: NO_STORE });

  const update: Partial<typeof schema.places.$inferInsert> = {};
  if (typeof body.name === "string") {
    if (body.name.trim().length < 2 || body.name.length > 120) return NextResponse.json({ error: "invalid name" }, { status: 400, headers: NO_STORE });
    update.name = body.name.trim();
  }
  if (body.kind !== undefined) {
    if (body.kind !== "ph" && body.kind !== "cs" && body.kind !== "ho") return NextResponse.json({ error: "invalid kind" }, { status: 400, headers: NO_STORE });
    update.kind = body.kind;
  }
  if (typeof body.district === "string") {
    if (body.district.trim().length < 2 || body.district.length > 120) return NextResponse.json({ error: "invalid district" }, { status: 400, headers: NO_STORE });
    update.district = body.district.trim();
  }
  if (typeof body.phone === "string") {
    if (!/^[+\d][\d\s().-]{5,24}$/.test(body.phone.trim())) return NextResponse.json({ error: "invalid phone" }, { status: 400, headers: NO_STORE });
    update.phone = body.phone.trim();
  }
  if (body.mapX !== undefined) {
    if (typeof body.mapX !== "number" || body.mapX < 0 || body.mapX > 100) return NextResponse.json({ error: "invalid mapX" }, { status: 400, headers: NO_STORE });
    update.mapX = body.mapX;
  }
  if (body.mapY !== undefined) {
    if (typeof body.mapY !== "number" || body.mapY < 0 || body.mapY > 100) return NextResponse.json({ error: "invalid mapY" }, { status: 400, headers: NO_STORE });
    update.mapY = body.mapY;
  }
  if (body.distanceM !== undefined) {
    if (typeof body.distanceM !== "number" || !Number.isFinite(body.distanceM) || body.distanceM < 0 || body.distanceM > 100000) return NextResponse.json({ error: "invalid distanceM" }, { status: 400, headers: NO_STORE });
    update.distanceM = Math.round(body.distanceM);
  }
  if (body.services !== undefined) {
    if (typeof body.services !== "string" || body.services.length > 500) return NextResponse.json({ error: "invalid services" }, { status: 400, headers: NO_STORE });
    update.services = body.services.trim();
  }
  const hoursChanged = body.openHour !== undefined || body.closeHour !== undefined || body.alwaysOpen !== undefined;
  if (typeof body.alwaysOpen !== "boolean" && body.alwaysOpen !== undefined) return NextResponse.json({ error: "invalid alwaysOpen" }, { status: 400, headers: NO_STORE });
  const [existingHours] = await db.select().from(schema.placeHours).where(eq(schema.placeHours.placeId, n)).limit(1);
  const alwaysOpen = typeof body.alwaysOpen === "boolean" ? body.alwaysOpen : Boolean(existingHours?.alwaysOpen);
  let nextOpen = existingHours?.openHour ?? 8;
  let nextClose = existingHours?.closeHour ?? 22;
  if (body.openHour !== undefined) {
    if (body.openHour !== null && (typeof body.openHour !== "number" || !Number.isInteger(body.openHour) || body.openHour < 0 || body.openHour > 23)) return NextResponse.json({ error: "invalid openHour" }, { status: 400, headers: NO_STORE });
    nextOpen = alwaysOpen ? 0 : (body.openHour as number | null) ?? 8;
  }
  if (body.closeHour !== undefined) {
    if (body.closeHour !== null && (typeof body.closeHour !== "number" || !Number.isInteger(body.closeHour) || body.closeHour < 0 || body.closeHour > 24)) return NextResponse.json({ error: "invalid closeHour" }, { status: 400, headers: NO_STORE });
    nextClose = alwaysOpen ? 24 : (body.closeHour as number | null) ?? 22;
  }
  if (body.lat !== undefined || body.lng !== undefined) {
    const lat = body.lat === undefined ? before.lat : body.lat;
    const lng = body.lng === undefined ? before.lng : body.lng;
    if (lat !== null && lng !== null) {
      if (typeof lat !== "number" || typeof lng !== "number" || lat < -90 || lat > 90 || lng < -180 || lng > 180) return NextResponse.json({ error: "invalid coordinates" }, { status: 400, headers: NO_STORE });
      update.geom = geomPoint(lat, lng);
    } else if (lat === null || lng === null) {
      update.geom = null;
    }
  }
  if (body.active !== undefined) {
    if (typeof body.active !== "boolean") return NextResponse.json({ error: "invalid active" }, { status: 400, headers: NO_STORE });
    update.status = body.active ? "published" : "archived";
  }
  if (body.status !== undefined) {
    if (body.status !== "published" && body.status !== "draft" && body.status !== "archived") return NextResponse.json({ error: "invalid status" }, { status: 400, headers: NO_STORE });
    update.status = body.status;
  }
  update.updatedAt = new Date();

  let alert: AuditInput | null = null;
  const row = await db.transaction(async (tx) => {
    const [updated] = await tx.update(schema.places).set(update).where(eq(schema.places.id, n)).returning(placeFields);
    if (hoursChanged) {
      for (let d = 0; d < 7; d++) {
        await tx
          .insert(schema.placeHours)
          .values({ placeId: n, day: d, openHour: alwaysOpen ? 0 : nextOpen, closeHour: alwaysOpen ? 24 : nextClose, alwaysOpen })
          .onConflictDoUpdate({
            target: [schema.placeHours.placeId, schema.placeHours.day],
            set: { openHour: alwaysOpen ? 0 : nextOpen, closeHour: alwaysOpen ? 24 : nextClose, alwaysOpen },
          });
      }
    }
    alert = { action: "update", tableName: "place", recordId: n, before, after: updated, userId: user.id, ip: clientIp(req) };
    await tx.insert(schema.auditLog).values(auditValues(alert));
    return updated;
  });
  if (alert) await sendAdminAlert(alert);
  const maps = await getHoursMaps(n);
  invalidatePublicCache();
  return NextResponse.json({ place: placeToUi(row, maps.get(n) ?? {}, dayOfWeekIso(dakarDateKey())) }, { headers: NO_STORE });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const limited = await guardMutation(req, "places-write");
  if (limited) return limited;
  const { id } = await params;
  const n = parseId(id);
  if (n == null) return NextResponse.json({ error: "invalid id" }, { status: 400, headers: NO_STORE });
  const guard = await requireRole(req, "place:write", { type: "place", placeId: n });
  if (guard.response) return guard.response;
  const db = getDb();
  const [before] = await db.select(placeFields).from(schema.places).where(eq(schema.places.id, n)).limit(1);
  if (!before) return NextResponse.json({ error: "not found" }, { status: 404, headers: NO_STORE });
  let alert: AuditInput | null = null;
  await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(schema.places)
      .set({ status: "archived", updatedAt: new Date() })
      .where(eq(schema.places.id, n))
      .returning(placeFields);
    alert = { action: "deactivate", tableName: "place", recordId: n, before, after: updated, userId: guard.user.id, ip: clientIp(req) };
    await tx.insert(schema.auditLog).values(auditValues(alert));
  });
  if (alert) await sendAdminAlert(alert);
  invalidatePublicCache();
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
