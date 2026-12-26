import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { auditValues } from "@/lib/audit";
import { clientIp } from "@/lib/ratelimit";
import { isRecord, readJsonBody, strLen } from "@/lib/validate";
import { getDb, schema } from "@/server/db";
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
  const body = await readJsonBody(req, 512);
  if (!isRecord(body) || !strLen(body.email, 3, 254) || !strLen(body.password, 1, 256)) {
    return NextResponse.json({ error: "Identifiant ou mot de passe incorrect." }, { status: 401, headers: NO_STORE });
  }
  const email = (body.email as string).trim().toLowerCase();
  const password = body.password as string;
  const limited = await loginRateLimit(req, email);
  if (limited) return limited;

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
    return NextResponse.json({ error: "Identifiant ou mot de passe incorrect." }, { status: 401, headers: NO_STORE });
  }

  try {
    await purgeExpiredSessions();
    const token = await createSession(user.id, req);
    await db
      .update(schema.users)
      .set({ lastLoginAt: new Date() })
      .where(eq(schema.users.id, user.id));
    await db.insert(schema.auditLog).values(
      auditValues({ action: "login", tableName: "session", userId: user.id, ip: clientIp(req) }),
    );
    const res = NextResponse.json({ ok: true, user: { id: user.id, role: user.role, placeId: user.placeId } }, { headers: NO_STORE });
    setSessionCookie(res, token);
    return res;
  } catch (e) {
    console.error("admin login", e);
    return NextResponse.json({ error: "service_unavailable" }, { status: 503, headers: NO_STORE });
  }
}
