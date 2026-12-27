import { rateLimit } from "@/lib/ratelimit";

export const DEFAULT_ALERT_EMAIL = "jambarrtech@gmail.com";

export function alertRecipient(): string {
  return process.env.ALERT_EMAIL?.trim() || DEFAULT_ALERT_EMAIL;
}

export function emailAlertsEnabled(): boolean {
  return Boolean(process.env.MAIL_RELAY_URL?.trim() && process.env.MAIL_RELAY_SECRET?.trim());
}

export async function sendEmail(to: string, subject: string, text: string): Promise<boolean> {
  const url = process.env.MAIL_RELAY_URL?.trim();
  const secret = process.env.MAIL_RELAY_SECRET?.trim();
  if (!url || !secret) {
    console.warn("email alert skipped: MAIL_RELAY_URL / MAIL_RELAY_SECRET not configured");
    return false;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return false;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "X-Mail-Relay-Secret": secret, "Content-Type": "application/json" },
      body: JSON.stringify({ to, subject, text }),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!res.ok) {
      console.error("mail relay failed", res.status);
      return false;
    }
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean };
    return Boolean(data.ok);
  } catch (e) {
    console.error("mail relay error", e);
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
