import { NextResponse } from "next/server";
import { and, eq, gt, sql } from "drizzle-orm";
import { audit } from "@/lib/audit";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { isRecord, readJsonBody } from "@/lib/validate";
import { getDb, schema } from "@/server/db";
import { constantTimeEqual, createSession, purgeExpiredSessions, setSessionCookie } from "@/server/session";
import { hashOtpCode, isOtpCode, isUuid, OTP_MAX_ATTEMPTS } from "@/server/otp";
import { assertSameOrigin } from "@/server/request-security";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(req: Request) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;
  const ip = clientIp(req);
  const limited = await rateLimit(`admin-verify-otp:${ip}`, 12, 15 * 60 * 1000);
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Trop de tentatives. Réessaie plus tard." },
      { status: 429, headers: { "Retry-After": String(limited.retryAfter), ...NO_STORE } },
    );
  }

  const body = await readJsonBody(req, 512);
  if (!isRecord(body) || !isUuid(body.challengeId) || !isOtpCode(body.code)) {
    return NextResponse.json({ error: "Code invalide." }, { status: 400, headers: NO_STORE });
  }
  const challengeId = body.challengeId;
  const code = body.code;
  const db = getDb();
  const [challenge] = await db
    .select()
    .from(schema.adminLoginChallenges)
    .where(and(eq(schema.adminLoginChallenges.id, challengeId), gt(schema.adminLoginChallenges.expiresAt, new Date())))
    .limit(1);
  if (!challenge || challenge.attempts >= OTP_MAX_ATTEMPTS) {
    return NextResponse.json({ error: "Code expiré ou invalide. Reconnectez-vous." }, { status: 401, headers: NO_STORE });
  }

  if (!constantTimeEqual(challenge.codeHash, hashOtpCode(code))) {
    const attempts = challenge.attempts + 1;
    if (attempts >= OTP_MAX_ATTEMPTS) {
      await db.delete(schema.adminLoginChallenges).where(eq(schema.adminLoginChallenges.id, challengeId));
    } else {
      await db
        .update(schema.adminLoginChallenges)
        .set({ attempts })
        .where(eq(schema.adminLoginChallenges.id, challengeId));
    }
    return NextResponse.json({ error: "Code invalide." }, { status: 401, headers: NO_STORE });
  }

  const [consumed] = await db
    .delete(schema.adminLoginChallenges)
    .where(
      and(
        eq(schema.adminLoginChallenges.id, challengeId),
        eq(schema.adminLoginChallenges.codeHash, challenge.codeHash),
        gt(schema.adminLoginChallenges.expiresAt, new Date()),
        sql`${schema.adminLoginChallenges.attempts} < ${OTP_MAX_ATTEMPTS}`,
      ),
    )
    .returning({ userId: schema.adminLoginChallenges.userId, email: schema.adminLoginChallenges.email });
  if (!consumed) {
    return NextResponse.json({ error: "Code déjà utilisé. Reconnectez-vous." }, { status: 401, headers: NO_STORE });
  }

  const [user] = await db.select().from(schema.users).where(eq(schema.users.id, consumed.userId)).limit(1);
  if (!user || !user.active) {
    return NextResponse.json({ error: "Compte inactif." }, { status: 403, headers: NO_STORE });
  }

  try {
    await purgeExpiredSessions();
    const token = await createSession(user.id, req);
    await db.update(schema.users).set({ lastLoginAt: new Date() }).where(eq(schema.users.id, user.id));
    await audit({ action: "login_2fa", tableName: "session", userId: user.id, ip, after: { email: consumed.email } });
    const res = NextResponse.json({ ok: true, user: { id: user.id, role: user.role, placeId: user.placeId } }, { headers: NO_STORE });
    setSessionCookie(res, token);
    return res;
  } catch (e) {
    console.error("admin verify otp", e);
    return NextResponse.json({ error: "service_unavailable" }, { status: 503, headers: NO_STORE });
  }
}
