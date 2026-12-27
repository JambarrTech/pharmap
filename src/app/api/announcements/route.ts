import { NextResponse } from "next/server";
import { and, asc, eq, gte, isNull, lte, or } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { auditValues, type AuditInput } from "@/lib/audit";
import { announcementToUi } from "@/lib/format";
import { clientIp } from "@/lib/ratelimit";
import { isAnnouncementIcon, isHexColor, isRecord, intIn, readJsonBody, strLen } from "@/lib/validate";
import { sendAdminAlert } from "@/server/email-alerts";
import { guardMutation, guardRead, invalidatePublicCache } from "@/server/mutation-guard";
import { requireRole } from "@/server/session";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(req: Request) {
  const limited = await guardRead(req, "announcements-read");
  if (limited) return limited;
  const { searchParams } = new URL(req.url);
  const all = searchParams.get("all") === "1";
  if (all) {
    const guard = await requireRole(req, "announcement:write", { type: "announcement" });
    if (guard.response) return guard.response;
  }
  const db = getDb();
  const now = new Date();
  const rows = await db
    .select()
    .from(schema.announcements)
    .where(
      all
        ? undefined
        : and(
            eq(schema.announcements.status, "active"),
            or(isNull(schema.announcements.startsAt), lte(schema.announcements.startsAt, now)),
            or(isNull(schema.announcements.endsAt), gte(schema.announcements.endsAt, now)),
          ),
    )
    .orderBy(asc(schema.announcements.sortOrder), asc(schema.announcements.id));
  return NextResponse.json({ announcements: rows.map(announcementToUi) }, { headers: NO_STORE });
}

export async function POST(req: Request) {
  const limited = await guardMutation(req, "announcements-write");
  if (limited) return limited;
  const guard = await requireRole(req, "announcement:write", { type: "announcement" });
  if (guard.response) return guard.response;

  const body = await readJsonBody(req);
  if (!isRecord(body) || !intIn(body.placeId, 1, 1_000_000) || !strLen(body.tag, 1, 60) || !strLen(body.title, 2, 160)) {
    return NextResponse.json({ error: "placeId, tag, title requis" }, { status: 400, headers: NO_STORE });
  }
  const detail = body.detail ?? "";
  if (typeof detail !== "string" || detail.length > 600) return NextResponse.json({ error: "invalid detail" }, { status: 400, headers: NO_STORE });
  const c1 = body.color1 ?? "#18B07A";
  const c2 = body.color2 ?? "#0B7A53";
  if (!isHexColor(c1) || !isHexColor(c2)) return NextResponse.json({ error: "invalid color" }, { status: 400, headers: NO_STORE });
  const icon = body.icon ?? "shield";
  if (!isAnnouncementIcon(icon)) return NextResponse.json({ error: "invalid icon" }, { status: 400, headers: NO_STORE });
  const active = body.active === undefined ? true : body.active;
  if (typeof active !== "boolean") return NextResponse.json({ error: "invalid active" }, { status: 400, headers: NO_STORE });

  const db = getDb();
  const [place] = await db.select({ id: schema.places.id }).from(schema.places).where(eq(schema.places.id, body.placeId)).limit(1);
  if (!place) return NextResponse.json({ error: "place not found" }, { status: 400, headers: NO_STORE });

  let alert: AuditInput | null = null;
  const row = await db.transaction(async (tx) => {
    const [a] = await tx
      .insert(schema.announcements)
      .values({
        placeId: body.placeId as number,
        tag: (body.tag as string).trim(),
        title: (body.title as string).trim(),
        detail: detail.trim(),
        color1: c1,
        color2: c2,
        icon,
        status: active ? "active" : "draft",
        startsAt: active ? new Date() : null,
        endsAt: active ? new Date(Date.now() + 30 * 864e5) : null,
        sortOrder: Number.isInteger(body.sortOrder) && (body.sortOrder as number) >= 0 ? (body.sortOrder as number) : 0,
      })
      .returning();
    alert = { action: "create", tableName: "announcement", recordId: a.id, after: a, userId: guard.user.id, ip: clientIp(req) };
    await tx.insert(schema.auditLog).values(auditValues(alert));
    return a;
  });
  if (alert) await sendAdminAlert(alert);
  invalidatePublicCache();
  return NextResponse.json({ announcement: announcementToUi(row) }, { status: 201, headers: NO_STORE });
}

export async function HEAD() {
  return new NextResponse(null, { status: 204, headers: NO_STORE });
}

