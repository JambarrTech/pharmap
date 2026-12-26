import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { and, eq, gt, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { can, type AdminAction, type AuthUser, type Resource } from "./authz";
import { getDb, schema } from "./db";
import { hashPassword } from "./password";
import { clientIp, rateLimit } from "@/lib/ratelimit";

export const SESSION_COOKIE = "pharmap_session";
const TTL_MS = 12 * 60 * 60 * 1000;

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function constantTimeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function adminPasswordConfigured(): boolean {
  return typeof process.env.ADMIN_PASSWORD === "string" && process.env.ADMIN_PASSWORD.length >= 8;
}

export function adminEmailConfigured(): boolean {
  return typeof process.env.ADMIN_EMAIL === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(process.env.ADMIN_EMAIL.trim());
}

export async function ensureSuperAdminUser(): Promise<AuthUser> {
  const db = getDb();
  const [existing] = await db
    .select()
    .from(schema.users)
    .where(and(eq(schema.users.role, "super_admin"), eq(schema.users.active, true)))
    .limit(1);
  const password = process.env.ADMIN_PASSWORD;
  if (existing) {
    if (!existing.passwordHash && password && password.length >= 8) {
      const hash = await hashPassword(password);
      await db.update(schema.users).set({ passwordHash: hash, updatedAt: new Date() }).where(eq(schema.users.id, existing.id));
    }
    return toAuthUser(existing);
  }

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!email || !password || password.length < 8) throw new Error("ADMIN_EMAIL / ADMIN_PASSWORD non configurés.");
  const hash = await hashPassword(password);
  await db
    .insert(schema.users)
    .values({ phone: email, name: "Super admin", passwordHash: hash, role: "super_admin", active: true })
    .onConflictDoNothing({ target: schema.users.phone });
  const [created] = await db.select().from(schema.users).where(eq(schema.users.phone, email)).limit(1);
  if (!created || created.role !== "super_admin") throw new Error("Impossible d'initialiser le compte super_admin.");
  if (!created.passwordHash) {
    await db.update(schema.users).set({ passwordHash: hash, updatedAt: new Date() }).where(eq(schema.users.id, created.id));
  }
  return toAuthUser(created);
}

export async function purgeExpiredSessions(): Promise<void> {
  await getDb().delete(schema.sessions).where(sql`${schema.sessions.expiresAt} <= NOW()`);
}

export function toAuthUser(u: typeof schema.users.$inferSelect): AuthUser {
  return { id: u.id, role: u.role, placeId: u.placeId, active: u.active };
}

export async function createSession(userId: string, req: Request): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  const db = getDb();
  await db.insert(schema.sessions).values({
    userId,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + TTL_MS),
    ip: clientIp(req),
    userAgent: req.headers.get("user-agent")?.slice(0, 200) ?? null,
  });
  return token;
}

export function setSessionCookie(res: NextResponse, token: string): void {
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: Math.floor(TTL_MS / 1000),
  });
}

export function readSessionToken(req: Request): string | null {
  const header = req.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === SESSION_COOKIE) {
      const v = rest.join("=");
      return v && /^[A-Za-z0-9_-]{30,100}$/.test(v) ? v : null;
    }
  }
  return null;
}

export async function getAuth(req: Request): Promise<AuthUser | null> {
  const token = readSessionToken(req);
  if (!token) return null;
  const db = getDb();
  const [row] = await db
    .select({ user: schema.users })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.sessions.userId, schema.users.id))
    .where(and(eq(schema.sessions.tokenHash, hashToken(token)), gt(schema.sessions.expiresAt, new Date())))
    .limit(1);
  if (!row || !row.user.active) return null;
  return toAuthUser(row.user);
}

export async function revokeSession(req: Request): Promise<void> {
  const token = readSessionToken(req);
  if (!token) return;
  await getDb().delete(schema.sessions).where(eq(schema.sessions.tokenHash, hashToken(token)));
}

export type GuardResult = { user: AuthUser; response?: undefined } | { user?: undefined; response: NextResponse };

export async function requireRole(req: Request, action: AdminAction, resource: Resource): Promise<GuardResult> {
  const user = await getAuth(req);
  if (!user) {
    return { response: NextResponse.json({ error: "unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } }) };
  }
  if (!can(user, action, resource)) {
    return { response: NextResponse.json({ error: "forbidden" }, { status: 403, headers: { "Cache-Control": "no-store" } }) };
  }
  return { user };
}

export async function loginRateLimit(req: Request, identifier?: string): Promise<NextResponse | null> {
  const keys = [`login-ip:${clientIp(req)}`];
  if (identifier) keys.push(`login-account:${hashToken(identifier.trim().toLowerCase())}`);
  const results = await Promise.all(keys.map((k) => rateLimit(k, 10, 15 * 60 * 1000)));
  const blocked = results.find((r) => !r.ok);
  if (blocked) {
    return NextResponse.json(
      { error: "Trop de tentatives. Réessaie plus tard." },
      { status: 429, headers: { "Retry-After": String(blocked.retryAfter), "Cache-Control": "no-store" } },
    );
  }
  return null;
}
