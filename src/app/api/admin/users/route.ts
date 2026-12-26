import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { auditValues } from "@/lib/audit";
import { clientIp } from "@/lib/ratelimit";
import { isRecord, readJsonBody, strLen } from "@/lib/validate";
import { getDb, schema } from "@/server/db";
import { guardMutation, guardRead } from "@/server/mutation-guard";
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

function isEmail(v: unknown): v is string {
  return strLen(v, 3, 254) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((v as string).trim());
}

function optionalPlaceId(v: unknown): number | null | undefined {
  if (v === undefined) return undefined;
  if (v === null || v === "") return null;
  if (typeof v !== "number" || !Number.isInteger(v) || v < 1 || v > 1_000_000) return undefined;
  return v;
}

export async function GET(req: Request) {
  const limited = await guardRead(req, "admin-users", 60);
  if (limited) return limited;
  const guard = await requireRole(req, "user:manage", { type: "user" });
  if (guard.response) return guard.response;
  const rows = await getDb().select(USER_FIELDS).from(schema.users).orderBy(asc(schema.users.createdAt));
  return NextResponse.json({ users: rows }, { headers: NO_STORE });
}

export async function POST(req: Request) {
  const limited = await guardMutation(req, "admin-users-write", 20);
  if (limited) return limited;
  const guard = await requireRole(req, "user:manage", { type: "user" });
  if (guard.response) return guard.response;
  const body = await readJsonBody(req, 2048);
  if (!isRecord(body) || !isEmail(body.phone) || !strLen(body.name, 2, 120) || !strongPassword(body.password)) {
    return NextResponse.json({ error: "email, nom et mot de passe (10 caractères min.) requis" }, { status: 400, headers: NO_STORE });
  }
  const role = typeof body.role === "string" && ROLES.has(body.role) ? body.role : null;
  if (!role) return NextResponse.json({ error: "invalid role" }, { status: 400, headers: NO_STORE });
  const placeId = optionalPlaceId(body.placeId);
  if (placeId === undefined) return NextResponse.json({ error: "invalid placeId" }, { status: 400, headers: NO_STORE });

  const db = getDb();
  const email = (body.phone as string).trim().toLowerCase();
  const [existing] = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.phone, email)).limit(1);
  if (existing) return NextResponse.json({ error: "Cet email est déjà utilisé." }, { status: 409, headers: NO_STORE });
  if (placeId != null) {
    const [place] = await db.select({ id: schema.places.id }).from(schema.places).where(eq(schema.places.id, placeId)).limit(1);
    if (!place) return NextResponse.json({ error: "place not found" }, { status: 400, headers: NO_STORE });
  }

  const passwordHash = await hashPassword(body.password);
  const [created] = await db
    .insert(schema.users)
    .values({ phone: email, name: (body.name as string).trim(), passwordHash, role: role as typeof schema.users.$inferInsert.role, placeId, active: true })
    .returning(USER_FIELDS);
  await db.insert(schema.auditLog).values(
    auditValues({ action: "create_user", tableName: "user", recordId: created.id, after: created, userId: guard.user.id, ip: clientIp(req) }),
  );
  return NextResponse.json({ user: created }, { status: 201, headers: NO_STORE });
}
