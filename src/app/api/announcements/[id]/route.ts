import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { auditValues, type AuditInput } from "@/lib/audit";
import { announcementToUi } from "@/lib/format";
import { clientIp } from "@/lib/ratelimit";
import { isAnnouncementIcon, isHexColor, isRecord, intIn, parseId, readJsonBody, strLen } from "@/lib/validate";
import { sendAdminAlert } from "@/server/email-alerts";
import { guardMutation, invalidatePublicCache } from "@/server/mutation-guard";
import { requireRole } from "@/server/session";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const limited = await guardMutation(req, "announcements-write");
  if (limited) return limited;
  const { id } = await params;
  const n = parseId(id);
  if (n == null) return NextResponse.json({ error: "invalid id" }, { status: 400, headers: NO_STORE });
  const guard = await requireRole(req, "announcement:write", { type: "announcement" });
  if (guard.response) return guard.response;
  const body = await readJsonBody(req);
  if (!isRecord(body)) return NextResponse.json({ error: "invalid body" }, { status: 400, headers: NO_STORE });

  const update: Partial<typeof schema.announcements.$inferInsert> = { updatedAt: new Date() };
  if (body.placeId !== undefined) {
    if (!intIn(body.placeId, 1, 1_000_000)) return NextResponse.json({ error: "invalid placeId" }, { status: 400, headers: NO_STORE });
    update.placeId = body.placeId;
  }
  if (body.tag !== undefined) {
    if (!strLen(body.tag, 1, 60)) return NextResponse.json({ error: "invalid tag" }, { status: 400, headers: NO_STORE });
    update.tag = (body.tag as string).trim();
  }
  if (body.title !== undefined) {
    if (!strLen(body.title, 2, 160)) return NextResponse.json({ error: "invalid title" }, { status: 400, headers: NO_STORE });
    update.title = (body.title as string).trim();
  }
  if (body.detail !== undefined) {
    if (typeof body.detail !== "string" || body.detail.length > 600) return NextResponse.json({ error: "invalid detail" }, { status: 400, headers: NO_STORE });
    update.detail = body.detail.trim();
  }
  if (body.color1 !== undefined) {
    if (!isHexColor(body.color1)) return NextResponse.json({ error: "invalid color1" }, { status: 400, headers: NO_STORE });
    update.color1 = body.color1;
  }
  if (body.color2 !== undefined) {
    if (!isHexColor(body.color2)) return NextResponse.json({ error: "invalid color2" }, { status: 400, headers: NO_STORE });
    update.color2 = body.color2;
  }
  if (body.icon !== undefined) {
    if (!isAnnouncementIcon(body.icon)) return NextResponse.json({ error: "invalid icon" }, { status: 400, headers: NO_STORE });
    update.icon = body.icon;
  }
  if (body.active !== undefined) {
    if (typeof body.active !== "boolean") return NextResponse.json({ error: "invalid active" }, { status: 400, headers: NO_STORE });
    update.status = body.active ? "active" : "draft";
    if (body.active) {
      update.startsAt = new Date();
      update.endsAt = new Date(Date.now() + 30 * 864e5);
    }
  }
  if (body.status !== undefined) {
    if (!["draft", "scheduled", "active", "expired"].includes(String(body.status))) return NextResponse.json({ error: "invalid status" }, { status: 400, headers: NO_STORE });
    update.status = body.status as typeof schema.announcements.$inferInsert.status;
  }

  const db = getDb();
  const [before] = await db.select().from(schema.announcements).where(eq(schema.announcements.id, n)).limit(1);
  if (!before) return NextResponse.json({ error: "not found" }, { status: 404, headers: NO_STORE });
  if (update.placeId != null) {
    const [place] = await db.select({ id: schema.places.id }).from(schema.places).where(eq(schema.places.id, update.placeId)).limit(1);
    if (!place) return NextResponse.json({ error: "place not found" }, { status: 400, headers: NO_STORE });
  }
  let alert: AuditInput | null = null;
  const row = await db.transaction(async (tx) => {
    const [a] = await tx.update(schema.announcements).set(update).where(eq(schema.announcements.id, n)).returning();
    alert = { action: "update", tableName: "announcement", recordId: n, before, after: a, userId: guard.user.id, ip: clientIp(req) };
    await tx.insert(schema.auditLog).values(auditValues(alert));
    return a;
  });
  if (alert) await sendAdminAlert(alert);
  invalidatePublicCache();
  return NextResponse.json({ announcement: announcementToUi(row) }, { headers: NO_STORE });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const limited = await guardMutation(req, "announcements-write");
  if (limited) return limited;
  const { id } = await params;
  const n = parseId(id);
  if (n == null) return NextResponse.json({ error: "invalid id" }, { status: 400, headers: NO_STORE });
  const guard = await requireRole(req, "announcement:write", { type: "announcement" });
  if (guard.response) return guard.response;
  const db = getDb();
  const [before] = await db.select().from(schema.announcements).where(eq(schema.announcements.id, n)).limit(1);
  if (!before) return NextResponse.json({ error: "not found" }, { status: 404, headers: NO_STORE });
  let alert: AuditInput | null = null;
  await db.transaction(async (tx) => {
    const [a] = await tx
      .update(schema.announcements)
      .set({ status: "expired", updatedAt: new Date() })
      .where(eq(schema.announcements.id, n))
      .returning();
    alert = { action: "deactivate", tableName: "announcement", recordId: n, before, after: a, userId: guard.user.id, ip: clientIp(req) };
    await tx.insert(schema.auditLog).values(auditValues(alert));
  });
  if (alert) await sendAdminAlert(alert);
  invalidatePublicCache();
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}

