import { NextResponse } from "next/server";
import { auditValues } from "@/lib/audit";
import { clientIp } from "@/lib/ratelimit";
import { getDb, schema } from "@/server/db";
import { adminPasswordConfigured, constantTimeEqual, createSession, ensureSuperAdminUser, loginRateLimit, setSessionCookie } from "@/server/session";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(req: Request) {
  const limited = loginRateLimit(req);
  if (limited) return limited;
  if (!adminPasswordConfigured()) {
    return NextResponse.json({ error: "ADMIN_PASSWORD non configuré (8 caractères minimum)." }, { status: 503, headers: NO_STORE });
  }
  const body = await req.json().catch(() => null) as { password?: unknown } | null;
  const password = typeof body?.password === "string" ? body.password : "";
  if (!password || !constantTimeEqual(password, process.env.ADMIN_PASSWORD!)) {
    return NextResponse.json({ error: "Mot de passe incorrect." }, { status: 401, headers: NO_STORE });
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
