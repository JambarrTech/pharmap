import { NextResponse } from "next/server";
import { and, asc, eq, gte, lt } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { auditValues, type AuditInput } from "@/lib/audit";
import { clientIp } from "@/lib/ratelimit";
import { sendAdminAlert } from "@/server/email-alerts";
import { addDaysIso, dakarDateKey } from "@/lib/time";
import { intIn, isRecord, readJsonBody } from "@/lib/validate";
import { guardMutation, guardRead, invalidatePublicCache } from "@/server/mutation-guard";
import { requireRole } from "@/server/session";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(req: Request) {
  const limited = await guardRead(req, "gardes-read");
  if (limited) return limited;
  const db = getDb();
  const base = dakarDateKey();
  const end = addDaysIso(base, 7);
  const rows = await db
    .select({ date: schema.dutySchedule.date, placeId: schema.dutySchedule.placeId, placeName: schema.places.name })
    .from(schema.dutySchedule)
    .innerJoin(schema.places, eq(schema.dutySchedule.placeId, schema.places.id))
    .where(and(eq(schema.dutySchedule.status, "published"), eq(schema.places.status, "published"), gte(schema.dutySchedule.date, base), lt(schema.dutySchedule.date, end)))
    .orderBy(asc(schema.dutySchedule.date));
  const byDate = new Map(rows.map((r) => [r.date, r]));
  const out = Array.from({ length: 7 }, (_, i) => {
    const date = addDaysIso(base, i);
    const g = byDate.get(date);
    return { date, placeId: g?.placeId ?? null, placeName: g?.placeName ?? null };
  });
  return NextResponse.json({ gardes: out, serverDate: base }, { headers: NO_STORE });
}

export async function PUT(req: Request) {
  const limited = await guardMutation(req, "duty-write");
  if (limited) return limited;
  const guard = await requireRole(req, "duty:write", { type: "duty" });
  if (guard.response) return guard.response;

  const body = await readJsonBody(req, 512);
  if (!isRecord(body) || !intIn(body.dayIndex, 0, 6) || !intIn(body.placeId, 1, 1_000_000)) {
    return NextResponse.json({ error: "dayIndex (0-6) et placeId requis" }, { status: 400, headers: NO_STORE });
  }
  const db = getDb();
  const [place] = await db
    .select({ id: schema.places.id })
    .from(schema.places)
    .where(and(eq(schema.places.id, body.placeId), eq(schema.places.kind, "ph"), eq(schema.places.status, "published")))
    .limit(1);
  if (!place) return NextResponse.json({ error: "invalid pharmacy" }, { status: 400, headers: NO_STORE });

  const date = addDaysIso(dakarDateKey(), body.dayIndex);
  let alert: AuditInput | null = null;
  const result = await db.transaction(async (tx) => {
    const [before] = await tx
      .select()
      .from(schema.dutySchedule)
      .where(and(eq(schema.dutySchedule.date, date), eq(schema.dutySchedule.status, "published")))
      .limit(1);
    const row = before
      ? (await tx.update(schema.dutySchedule).set({ placeId: body.placeId as number, updatedAt: new Date() }).where(eq(schema.dutySchedule.id, before.id)).returning())[0]
      : (await tx.insert(schema.dutySchedule).values({ date, placeId: body.placeId as number, status: "published", publishedAt: new Date(), publishedBy: guard.user.id }).returning())[0];
    alert = {
      action: before ? "update" : "create",
      tableName: "duty_schedule",
      recordId: row.id,
      before: before ?? null,
      after: row,
      userId: guard.user.id,
      ip: clientIp(req),
    };
    await tx.insert(schema.auditLog).values(auditValues(alert));
    return row;
  });
  if (alert) await sendAdminAlert(alert);
  invalidatePublicCache();
  return NextResponse.json({ ok: true, garde: { date: result.date, placeId: result.placeId } }, { headers: NO_STORE });
}

export async function HEAD() {
  return new NextResponse(null, { status: 204, headers: NO_STORE });
}
