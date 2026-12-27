import { NextResponse } from "next/server";
import { eq, lt } from "drizzle-orm";
import { audit } from "@/lib/audit";
import { clientIp } from "@/lib/ratelimit";
import { isRecord, readJsonBody, strLen } from "@/lib/validate";
import { getDb, schema } from "@/server/db";
import { alertRecipient, emailAlertsEnabled, sendFailedLoginAlert, sendOtpEmail } from "@/server/email-alerts";
import { generateOtpCode, hashOtpCode, OTP_TTL_MS } from "@/server/otp";
import { verifyPassword } from "@/server/password";
import { assertSameOrigin } from "@/server/request-security";
import {
  adminEmailConfigured,
  adminPasswordConfigured,
  constantTimeEqual,
  createSession,
  ensureSuperAdminUser,
  loginRateLimit,
  purgeExpiredSessions,
  setSessionCookie,
} from "@/server/session";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(req: Request) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;
  const ip = clientIp(req);
  const body = await readJsonBody(req, 512);
  if (!isRecord(body) || !strLen(body.email, 3, 254) || !strLen(body.password, 1, 256)) {
    return NextResponse.json({ error: "Identifiant ou mot de passe incorrect." }, { status: 401, headers: NO_STORE });
  }
  const email = (body.email as string).trim().toLowerCase();
  const password = body.password as string;
  const limited = await loginRateLimit(req, email);
  if (limited) {
    await sendFailedLoginAlert(email, ip, "trop de tentatives (429)").catch((e) => console.error("failed login alert", e));
    return limited;
  }

  const db = getDb();
  let row: typeof schema.users.$inferSelect | undefined;
  try {
    [row] = await db.select().from(schema.users).where(eq(schema.users.phone, email)).limit(1);
  } catch (e) {
    console.error("admin login lookup", e);
    return NextResponse.json({ error: "service_unavailable" }, { status: 503, headers: NO_STORE });
  }
  const envMatches =
    adminEmailConfigured() &&
    adminPasswordConfigured() &&
    constantTimeEqual(email, process.env.ADMIN_EMAIL!.trim().toLowerCase()) &&
    constantTimeEqual(password, process.env.ADMIN_PASSWORD!);

  let user = row && row.active ? row : null;
  if ((!user || !user.passwordHash) && envMatches) {
    try {
      const boot = await ensureSuperAdminUser();
      if (boot.role === "super_admin") {
        const [booted] = await db.select().from(schema.users).where(eq(schema.users.id, boot.id)).limit(1);
        if (booted && booted.active) user = booted;
      }
    } catch (e) {
      console.error("admin login bootstrap", e);
      return NextResponse.json({ error: "service_unavailable" }, { status: 503, headers: NO_STORE });
    }
  }

  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    await sendFailedLoginAlert(email, ip, "identifiants invalides").catch((e) => console.error("failed login alert", e));
    return NextResponse.json({ error: "Identifiant ou mot de passe incorrect." }, { status: 401, headers: NO_STORE });
  }

  try {
    await purgeExpiredSessions();
    await db.delete(schema.adminLoginChallenges).where(lt(schema.adminLoginChallenges.expiresAt, new Date()));

    if (emailAlertsEnabled()) {
      const code = generateOtpCode();
      const recipient = alertRecipient();
      const [challenge] = await db
        .insert(schema.adminLoginChallenges)
        .values({
          userId: user.id,
          codeHash: hashOtpCode(code),
          email: user.phone,
          expiresAt: new Date(Date.now() + OTP_TTL_MS),
          ip,
        })
        .returning({ id: schema.adminLoginChallenges.id });

      const sentToAlert = await sendOtpEmail(recipient, code, ip);
      const sentToAccount =
        user.phone.toLowerCase() === recipient.toLowerCase() ? sentToAlert : await sendOtpEmail(user.phone, code, ip);
      if (!sentToAlert && !sentToAccount) {
        await db.delete(schema.adminLoginChallenges).where(eq(schema.adminLoginChallenges.id, challenge.id));
        return NextResponse.json({ error: "service_unavailable" }, { status: 503, headers: NO_STORE });
      }
      return NextResponse.json(
        { ok: true, mfa: true, challengeId: challenge.id, expiresIn: OTP_TTL_MS / 1000, alertEmail: recipient },
        { headers: NO_STORE },
      );
    }

    const token = await createSession(user.id, req);
    await db.update(schema.users).set({ lastLoginAt: new Date() }).where(eq(schema.users.id, user.id));
    await audit({ action: "login", tableName: "session", userId: user.id, ip });
    const res = NextResponse.json({ ok: true, mfa: false, user: { id: user.id, role: user.role, placeId: user.placeId } }, { headers: NO_STORE });
    setSessionCookie(res, token);
    return res;
  } catch (e) {
    console.error("admin login", e);
    return NextResponse.json({ error: "service_unavailable" }, { status: 503, headers: NO_STORE });
  }
}
