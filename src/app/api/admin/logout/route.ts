import { NextResponse } from "next/server";
import { auditValues } from "@/lib/audit";
import { clientIp } from "@/lib/ratelimit";
import { getDb, schema } from "@/server/db";
import { guardMutation } from "@/server/mutation-guard";
import { getAuth, revokeSession, SESSION_COOKIE } from "@/server/session";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(req: Request) {
  const limited = await guardMutation(req, "admin-logout", 30);
  if (limited) return limited;
  const user = await getAuth(req);
  if (user) {
    try {
      await getDb().insert(schema.auditLog).values(
        auditValues({ action: "logout", tableName: "session", userId: user.id, ip: clientIp(req) }),
      );
    } catch (e) {
      console.error("logout audit", e);
    }
  }
  await revokeSession(req);
  const res = NextResponse.json({ ok: true }, { headers: NO_STORE });
  res.cookies.set(SESSION_COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 0 });
  return res;
}
