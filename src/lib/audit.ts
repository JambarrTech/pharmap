import { sendAdminAlert } from "@/server/email-alerts";
import { getDb, schema } from "@/server/db";

export type AuditInput = {
  action: string;
  tableName: string;
  recordId?: string | number | null;
  before?: unknown;
  after?: unknown;
  userId?: string | null;
  ip?: string | null;
};

export function auditValues(input: AuditInput) {
  return {
    userId: input.userId ?? null,
    action: input.action,
    tableName: input.tableName,
    recordId: input.recordId == null ? null : String(input.recordId),
    before: (input.before == null ? null : input.before) as never,
    after: (input.after == null ? null : input.after) as never,
  };
}

export async function audit(input: AuditInput): Promise<void> {
  try {
    await getDb().insert(schema.auditLog).values(auditValues(input));
  } catch (e) {
    console.error("audit_log", e);
    return;
  }
  try {
    await sendAdminAlert(input);
  } catch (e) {
    console.error("admin_email_alert", e);
  }
}
