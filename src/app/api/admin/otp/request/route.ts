import { NextResponse } from "next/server";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { isRecord, readJsonBody, strLen } from "@/lib/validate";
import { requestOtp, type OtpChannel } from "@/server/otp";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(req: Request) {
  const ip = clientIp(req);
  const lim = rateLimit(`otp-request:${ip}`, 5, 60 * 1000);
  if (!lim.ok) return NextResponse.json({ error: "Trop de demandes. Réessaie plus tard." }, { status: 429, headers: { ...NO_STORE, "Retry-After": String(lim.retryAfter) } });
  const body = await readJsonBody(req, 1024);
  if (!isRecord(body) || !strLen(body.phone, 8, 20)) {
    return NextResponse.json({ error: "Numéro de téléphone invalide." }, { status: 400, headers: NO_STORE });
  }
  const channel: OtpChannel = body.channel === "whatsapp" ? "whatsapp" : "sms";
  try {
    const { phone, expiresAt } = await requestOtp({ phone: body.phone as string, channel });
    return NextResponse.json({ ok: true, phone, expiresAt: expiresAt.toISOString() }, { headers: NO_STORE });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Code indisponible." }, { status: 400, headers: NO_STORE });
  }
}
