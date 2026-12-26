import { NextResponse } from "next/server";
import { and, count, eq, ne } from "drizzle-orm";
import { auditValues } from "@/lib/audit";
import { clientIp } from "@/lib/ratelimit";
import { isRecord, readJsonBody, strLen } from "@/lib/validate";
import { getDb, schema } from "@/server/db";
import { guardMutation } from "@/server/mutation-guard";
import { hashPassword, strongPassword } from "@/server/password";
import { requireRole } from "@/server/session";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };
const ROLES = new Set(["super_admin", "moderateur", "pharmacien"]);
const USER_FIELDS = {
  id: schema.users.id,
  phone: schema.users.phone,
  name: schema.users.name,
  role: schema.users.role,
  placeId: schema.users.placeId,
  active: schema.users.active,
  lastLoginAt: schema.users.lastLoginAt,
  createdAt: schema.users.createdAt,
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const limited = await guardMutation(req, "admin-users-write", 20);
  if (limited) return limited;
  const guard = await requireRole(req, "user:manage", { type: "user" });
  if (guard.response) return guard.response;
  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ error: "invalid id" }, { status: 400, headers: NO_STORE });
  const n = id.toLowerCase();
  const body = await readJsonBody(req, 2048);
  if (!isRecord(body)) return NextResponse.json({ error: "invalid body" }, { status: 400, headers: NO_STORE });

  const db = getDb();
  const [before] = await db.select().from(schema.users).where(eq(schema.users.id, n)).limit(1);
  if (!before) return NextResponse.json({ error: "not found" }, { status: 404, headers: NO_STORE });

  const update: Partial<typeof schema.users.$inferInsert> = { updatedAt: new Date() };
  if (body.name !== undefined) {
    if (!strLen(body.name, 2, 120)) return NextResponse.json({ error: "invalid name" }, { status: 400, headers: NO_STORE });
    update.name = (body.name as string).trim();
  }
  if (body.role !== undefined) {
    if (typeof body.role !== "string" || !ROLES.has(body.role)) return NextResponse.json({ error: "invalid role" }, { status: 400, headers: NO_STORE });
    update.role = body.role as typeof schema.users.$inferInsert.role;
  }
  if (body.placeId !== undefined) {
    if (body.placeId === null || body.placeId === "") update.placeId = null;
    else if (typeof body.placeId !== "number" || !Number.isInteger(body.placeId) || body.placeId < 1 || body.placeId > 1_000_000) {
      return NextResponse.json({ error: "invalid placeId" }, { status: 400, headers: NO_STORE });
    } else {
      const [place] = await db.select({ id: schema.places.id }).from(schema.places).where(eq(schema.places.id, body.placeId)).limit(1);
      if (!place) return NextResponse.json({ error: "place not found" }, { status: 400, headers: NO_STORE });
      update.placeId = body.placeId;
    }
  }
  if (body.active !== undefined) {
    if (typeof body.active !== "boolean") return NextResponse.json({ error: "invalid active" }, { status: 400, headers: NO_STORE });
    update.active = body.active;
  }
  if (body.password !== undefined) {
    if (!strongPassword(body.password)) return NextResponse.json({ error: "Mot de passe trop faible (10 caractères min.)" }, { status: 400, headers: NO_STORE });
    update.passwordHash = await hashPassword(body.password);
  }

  const nextRole = update.role ?? before.role;
  const nextActive = update.active ?? before.active;
  if (before.id === guard.user.id && (!nextActive || nextRole !== "super_admin")) {
    return NextResponse.json({ error: "Impossible de retirer son propre accès super_admin." }, { status: 400, headers: NO_STORE });
  }
  if (before.role === "super_admin" && before.active && (!nextActive || nextRole !== "super_admin")) {
    const [others] = await db
      .select({ n: count() })
      .from(schema.users)
      .where(and(eq(schema.users.role, "super_admin"), eq(schema.users.active, true), ne(schema.users.id, n)));
    if (!others?.n) return NextResponse.json({ error: "Au moins un super_admin actif est requis." }, { status: 400, headers: NO_STORE });
  }

  const [updated] = await db.update(schema.users).set(update).where(eq(schema.users.id, n)).returning(USER_FIELDS);
  if (update.active === false) {
    await db.delete(schema.sessions).where(eq(schema.sessions.userId, n));
  }
  const { passwordHash: _ignored, ...beforeSafe } = before;
  await db.insert(schema.auditLog).values(
    auditValues({ action: "update_user", tableName: "user", recordId: n, before: beforeSafe, after: updated, userId: guard.user.id, ip: clientIp(req) }),
  );
  return NextResponse.json({ user: updated }, { headers: NO_STORE });
}
