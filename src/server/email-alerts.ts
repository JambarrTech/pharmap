import { rateLimit } from "@/lib/ratelimit";

export const DEFAULT_ALERT_EMAIL = "jambarrtech@gmail.com";
const DEFAULT_FROM = "onboarding@resend.dev";
const RESEND_URL = "https://api.resend.com/emails";

export function alertRecipient(): string {
  return process.env.ALERT_EMAIL?.trim() || DEFAULT_ALERT_EMAIL;
}

export function emailAlertsEnabled(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

export async function sendEmail(to: string, subject: string, text: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) {
    console.warn("email alert skipped: RESEND_API_KEY not configured");
    return false;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return false;
  try {
    const res = await fetch(RESEND_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.ALERT_FROM?.trim() || DEFAULT_FROM, to: [to], subject, text }),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!res.ok) {
      console.error("resend email failed", res.status);
      return false;
    }
    return true;
  } catch (e) {
    console.error("resend email error", e);
    return false;
  }
}

function redact(value: unknown): string {
  if (value == null) return "—";
  try {
    const s = JSON.stringify(value, (k, v) => (/password|token|secret|hash/i.test(k) ? "[redacted]" : v));
    return (s ?? "").slice(0, 1200);
  } catch {
    return "[unserializable]";
  }
}

export type AdminAlertInput = {
  action: string;
  tableName: string;
  recordId?: string | number | null;
  before?: unknown;
  after?: unknown;
  userId?: string | null;
  ip?: string | null;
};

export async function sendAdminAlert(input: AdminAlertInput): Promise<void> {
  try {
    const limited = await rateLimit("admin-email-alert", 60, 60 * 1000);
    if (!limited.ok) return;
  } catch {
    return;
  }
  const subject = `[PHARMAP] ${input.action} · ${input.tableName}`;
  const text = [
    "Alerte d'administration PHARMAP",
    `Date : ${new Date().toISOString()}`,
    `Action : ${input.action}`,
    `Table : ${input.tableName}`,
    `Enregistrement : ${input.recordId ?? "—"}`,
    `Acteur : ${input.userId ?? "—"}`,
    `IP : ${input.ip ?? "—"}`,
    `Avant : ${redact(input.before)}`,
    `Après : ${redact(input.after)}`,
  ].join("\n");
  await sendEmail(alertRecipient(), subject, text);
}

export async function sendOtpEmail(to: string, code: string, ip: string | null): Promise<boolean> {
  const subject = "PHARMAP — Code de confirmation (2FA)";
  const text = [
    "Connexion à l'espace d'administration PHARMAP",
    `Code de confirmation (12 caractères) : ${code}`,
    "Ce code est valable 5 minutes et à usage unique.",
    `Compte : ${to}`,
    `IP : ${ip ?? "—"}`,
    "Si vous n'êtes pas à l'origine de cette demande, ignorez cet email.",
  ].join("\n");
  return sendEmail(to, subject, text);
}

export async function sendFailedLoginAlert(email: string, ip: string | null, reason: string): Promise<void> {
  try {
    const limited = await rateLimit("admin-email-failed-login", 3, 15 * 60 * 1000);
    if (!limited.ok) return;
  } catch {
    return;
  }
  const subject = "[PHARMAP] Tentative de connexion échouée";
  const text = [
    "Alerte de sécurité PHARMAP",
    `Date : ${new Date().toISOString()}`,
    `Identifiant : ${email}`,
    `Motif : ${reason}`,
    `IP : ${ip ?? "—"}`,
  ].join("\n");
  await sendEmail(alertRecipient(), subject, text);
}
