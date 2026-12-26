import { NextResponse } from "next/server";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { escapeLike } from "@/lib/validate";
import { guardRead } from "@/server/mutation-guard";
import { requireRole } from "@/server/session";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(req: Request) {
  const limited = await guardRead(req, "admin-audit", 60);
  if (limited) return limited;
  const guard = await requireRole(req, "audit:read", { type: "audit" });
  if (guard.response) return guard.response;
  const { searchParams } = new URL(req.url);
  const table = searchParams.get("table")?.slice(0, 60) || null;
  const action = searchParams.get("action")?.slice(0, 60) || null;
  const q = searchParams.get("q")?.slice(0, 60) || null;
  const like = q ? `%${escapeLike(q)}%` : null;

  const rows = await getDb()
    .select()
    .from(schema.auditLog)
    .where(
      and(
        table ? eq(schema.auditLog.tableName, table) : undefined,
        action ? eq(schema.auditLog.action, action) : undefined,
        like
          ? or(
              ilike(schema.auditLog.action, like),
              ilike(schema.auditLog.tableName, like),
              sql`${schema.auditLog.recordId} ILIKE ${like}`,
            )
          : undefined,
      ),
    )
    .orderBy(desc(schema.auditLog.createdAt))
    .limit(200);
  return NextResponse.json({ entries: rows }, { headers: NO_STORE });
}
