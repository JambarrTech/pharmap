import { createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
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

function otpSecret(): string {
  const secret = process.env.AUTH_SECRET ?? process.env.OTP_SECRET;
  if (!secret || secret.length < 32) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("AUTH_SECRET (≥ 32 caractères) est obligatoire en production.");
    }
    return "dev-only-secret-not-for-production";
  }
  return secret;
}

export function hashOtp(phone: string, code: string, salt = ""): string {
  return createHmac("sha256", otpSecret()).update(`${salt}:${phone}:${code}`).digest("hex");
}

export function otpMatches(phone: string, code: string, storedHash: string, salt = ""): boolean {
  const a = Buffer.from(hashOtp(phone, code, salt));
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
  let phone: string;
  try {
    phone = normalizePhone(rawPhone);
  } catch {
    throw new Error("Code indisponible pour ce numéro.");
  }
  const db = getDb();
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(schema.otpCodes)
    .where(and(eq(schema.otpCodes.phone, phone), gt(schema.otpCodes.createdAt, new Date(Date.now() - 3_600_000))));
  if (count >= MAX_PER_HOUR) throw new Error("Trop de codes demandés. Réessaie plus tard.");

  const code = generateOtp();
  const salt = randomBytes(16).toString("hex");
  const expiresAt = new Date(Date.now() + TTL_MS);

  const inserted = await db.execute(sql`
    INSERT INTO "otp_codes" ("phone", "code_hash", "salt", "channel", "expires_at")
    SELECT ${phone}, ${hashOtp(phone, code, salt)}, ${salt}, ${channel}, ${expiresAt}
    WHERE NOT EXISTS (
      SELECT 1 FROM "otp_codes"
      WHERE "phone" = ${phone} AND "consumed_at" IS NULL AND "created_at" > NOW() - (${COOLDOWN_MS} * INTERVAL '1 millisecond')
    )
    AND (
      SELECT count(*) FROM "otp_codes"
      WHERE "phone" = ${phone} AND "created_at" > NOW() - INTERVAL '1 hour'
    ) < ${MAX_PER_HOUR}
    RETURNING "id"
  `);
  if (!inserted.rows.length) {
    throw new Error("Trop de demandes. Réessaie dans une minute.");
  }
  await sender.send(phone, code, "login");
  return { phone, expiresAt };
}

export async function verifyOtp(rawPhone: string, code: string): Promise<boolean> {
  let phone: string;
  try {
    phone = normalizePhone(rawPhone);
  } catch {
    return false;
  }
  const db = getDb();
  const [row] = await db
    .select()
    .from(schema.otpCodes)
    .where(and(eq(schema.otpCodes.phone, phone), isNull(schema.otpCodes.consumedAt), gt(schema.otpCodes.expiresAt, new Date())))
    .orderBy(desc(schema.otpCodes.createdAt))
    .limit(1);
  if (!row) return false;

  const [attempt] = await db
    .update(schema.otpCodes)
    .set({ attempts: sql`${schema.otpCodes.attempts} + 1` })
    .where(and(eq(schema.otpCodes.id, row.id), isNull(schema.otpCodes.consumedAt), sql`${schema.otpCodes.attempts} < ${MAX_ATTEMPTS}`))
    .returning();

  if (!attempt) return false;
  const matches = otpMatches(phone, code, attempt.codeHash, attempt.salt);
  if (matches || attempt.attempts + 1 >= MAX_ATTEMPTS) {
    await db
      .update(schema.otpCodes)
      .set({ consumedAt: new Date() })
      .where(eq(schema.otpCodes.id, attempt.id));
  }
  return matches;
}
