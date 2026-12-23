import { prisma } from "./db";

export type AuditInput = {
  action: string;
  tableName: string;
  recordId?: string | number | null;
  before?: unknown;
  after?: unknown;
  userId?: string | null;
};

function json(v: unknown): string | null {
  if (v === undefined || v === null) return null;
  try {
    return JSON.stringify(v);
  } catch {
    return null;
  }
}

/** Écrit une entrée d'audit immuable. Ne jamais laisser une erreur d'audit casser l'action métier. */
export async function audit(input: AuditInput): Promise<void> {
  try {
    const before = json(input.before);
    const after = json(input.after);
    await prisma.$executeRaw`
      INSERT INTO "audit_log" ("user_id", "action", "table_name", "record_id", "before", "after", "created_at")
      VALUES (${input.userId ?? null}, ${input.action}, ${input.tableName}, ${input.recordId == null ? null : String(input.recordId)}, ${before}::jsonb, ${after}::jsonb, NOW())
    `;
  } catch (e) {
    console.error("audit_log", e);
  }
}
