import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { getDb, schema } from "./db";
import { getOtpSender, type OtpSender } from "./otp-sender";

const TTL_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const COOLDOWN_MS = 60 * 1000;
const MAX_PER_HOUR = 5;

export type OtpChannel = "sms" | "whatsapp";

export function normalizePhone(input: string): string {
  const digits = input.replace(/\D/g, "");
  const phone = digits.startsWith("221") ? digits : "221" + digits.replace(/^0+/, "");
  if (!/^2217\d{8}$/.test(phone)) throw new Error("Numéro de téléphone sénégalais invalide.");
  return phone;
}

export function generateOtp(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export function hashOtp(phone: string, code: string): string {
  const secret = process.env.AUTH_SECRET ?? process.env.OTP_SECRET ?? "dev-only-secret";
  return createHmac("sha256", secret).update(`${phone}:${code}`).digest("hex");
}

export function otpMatches(phone: string, code: string, storedHash: string): boolean {
  const a = Buffer.from(hashOtp(phone, code));
  const b = Buffer.from(storedHash);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function requestOtp({
  phone: rawPhone,
  channel = "sms",
  sender = getOtpSender(),
}: {
  phone: string;
  channel?: OtpChannel;
  sender?: OtpSender;
}): Promise<{ phone: string; expiresAt: Date }> {
  const phone = normalizePhone(rawPhone);
  const db = getDb();

  const [last] = await db
    .select()
    .from(schema.otpCodes)
    .where(and(eq(schema.otpCodes.phone, phone), isNull(schema.otpCodes.consumedAt)))
    .orderBy(desc(schema.otpCodes.createdAt))
    .limit(1);
  if (last && Date.now() - last.createdAt.getTime() < COOLDOWN_MS) {
    throw new Error("Trop de demandes. Réessaie dans une minute.");
  }

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(schema.otpCodes)
    .where(and(eq(schema.otpCodes.phone, phone), gt(schema.otpCodes.createdAt, new Date(Date.now() - 3_600_000))));
  if (count >= MAX_PER_HOUR) throw new Error("Trop de codes demandés. Réessaie plus tard.");

  const code = generateOtp();
  const expiresAt = new Date(Date.now() + TTL_MS);
  await db.insert(schema.otpCodes).values({ phone, codeHash: hashOtp(phone, code), channel, expiresAt });
  await sender.send(phone, code, "login");
  return { phone, expiresAt };
}

export async function verifyOtp(rawPhone: string, code: string): Promise<boolean> {
  const phone = normalizePhone(rawPhone);
  const db = getDb();
  const [row] = await db
    .select()
    .from(schema.otpCodes)
    .where(and(eq(schema.otpCodes.phone, phone), isNull(schema.otpCodes.consumedAt)))
    .orderBy(desc(schema.otpCodes.createdAt))
    .limit(1);
  if (!row) return false;

  if (row.expiresAt.getTime() < Date.now() || row.attempts >= MAX_ATTEMPTS) {
    await db.update(schema.otpCodes).set({ consumedAt: new Date() }).where(eq(schema.otpCodes.id, row.id));
    return false;
  }

  if (!otpMatches(phone, code, row.codeHash)) {
    await db.update(schema.otpCodes).set({ attempts: row.attempts + 1 }).where(eq(schema.otpCodes.id, row.id));
    return false;
  }

  await db.update(schema.otpCodes).set({ consumedAt: new Date() }).where(eq(schema.otpCodes.id, row.id));
  return true;
}
