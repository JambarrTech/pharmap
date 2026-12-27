import { createHmac, randomInt } from "node:crypto";

export const OTP_LENGTH = 12;
export const OTP_TTL_MS = 5 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CODE_RE = new RegExp(`^\\d{${OTP_LENGTH}}$`);

export function generateOtpCode(): string {
  return Array.from({ length: OTP_LENGTH }, () => String(randomInt(10))).join("");
}

function otpSecret(): string {
  return process.env.OTP_SECRET?.trim() || process.env.ADMIN_PASSWORD || process.env.DATABASE_URL || "pharmap-otp-dev";
}

export function hashOtpCode(code: string): string {
  return createHmac("sha256", otpSecret()).update(code).digest("hex");
}

export function isOtpCode(v: unknown): v is string {
  return typeof v === "string" && CODE_RE.test(v);
}

export function isUuid(v: unknown): v is string {
  return typeof v === "string" && UUID_RE.test(v);
}
