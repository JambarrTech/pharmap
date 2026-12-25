import { NextResponse } from "next/server";
import { auditValues } from "@/lib/audit";
import { clientIp } from "@/lib/ratelimit";
import { isRecord, readJsonBody, strLen } from "@/lib/validate";
import { getDb, schema } from "@/server/db";
import { adminEmailConfigured, adminPasswordConfigured, constantTimeEqual, createSession, ensureSuperAdminUser, loginRateLimit, setSessionCookie } from "@/server/session";
import { assertSameOrigin } from "@/server/request-security";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(req: Request) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;
  const limited = await loginRateLimit(req);
  if (limited) return limited;
  if (!adminEmailConfigured() || !adminPasswordConfigured()) {
    return NextResponse.json({ error: "Identifiants administrateur non configurés." }, { status: 503, headers: NO_STORE });
  }
  const body = await readJsonBody(req, 512);
  if (!isRecord(body) || !strLen(body.email, 3, 254) || !strLen(body.password, 1, 256)) {
    return NextResponse.json({ error: "Identifiant ou mot de passe incorrect." }, { status: 401, headers: NO_STORE });
  }
  const email = (body.email as string).trim().toLowerCase();
  const expectedEmail = process.env.ADMIN_EMAIL!.trim().toLowerCase();
  const password = body.password as string;
  if (!constantTimeEqual(email, expectedEmail) || !constantTimeEqual(password, process.env.ADMIN_PASSWORD!)) {
    return NextResponse.json({ error: "Identifiant ou mot de passe incorrect." }, { status: 401, headers: NO_STORE });
  }
  try {
    const user = await ensureSuperAdminUser();
    const token = await createSession(user.id, req);
    await getDb().insert(schema.auditLog).values(
      auditValues({ action: "login", tableName: "session", userId: user.id, ip: clientIp(req) }),
    );
    const res = NextResponse.json({ ok: true, user: { role: user.role } }, { headers: NO_STORE });
    setSessionCookie(res, token);
    return res;
  } catch (e) {
    console.error("admin login", e);
    return NextResponse.json({ error: "service_unavailable" }, { status: 503, headers: NO_STORE });
  }
}
