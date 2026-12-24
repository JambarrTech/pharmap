import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { auditValues } from "@/lib/audit";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { isRecord, readJsonBody, strLen } from "@/lib/validate";
import { getDb, schema } from "@/server/db";
import { normalizePhone, verifyOtp } from "@/server/otp";
import { createSession, setSessionCookie, toAuthUser } from "@/server/session";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(req: Request) {
  const ip = clientIp(req);
  const lim = rateLimit(`otp-verify:${ip}`, 15, 15 * 60 * 1000);
  if (!lim.ok) return NextResponse.json({ error: "Trop de tentatives. Réessaie plus tard." }, { status: 429, headers: { ...NO_STORE, "Retry-After": String(lim.retryAfter) } });
  const body = await readJsonBody(req, 1024);
  if (!isRecord(body) || !strLen(body.phone, 8, 20) || !strLen(body.code, 6, 6) || !/^\d{6}$/.test(body.code as string)) {
    return NextResponse.json({ error: "Téléphone et code à 6 chiffres requis." }, { status: 400, headers: NO_STORE });
  }
  const ok = await verifyOtp(body.phone as string, body.code as string);
  if (!ok) return NextResponse.json({ error: "Code invalide ou expiré." }, { status: 401, headers: NO_STORE });

  let phone: string;
  try {
    phone = normalizePhone(body.phone as string);
  } catch {
    return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: NO_STORE });
  }
  const [user] = await getDb().select().from(schema.users).where(and(eq(schema.users.phone, phone), eq(schema.users.active, true))).limit(1);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: NO_STORE });

  const token = await createSession(user.id, req);
  await getDb().insert(schema.auditLog).values(
    auditValues({ action: "login_otp", tableName: "session", userId: user.id, ip }),
  );
  const res = NextResponse.json({ ok: true, user: toAuthUser(user) }, { headers: NO_STORE });
  setSessionCookie(res, token);
  return res;
}
