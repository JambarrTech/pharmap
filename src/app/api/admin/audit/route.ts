import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

type Row = {
  id: number;
  userId: string | null;
  action: string;
  tableName: string;
  recordId: string | null;
  before: unknown;
  after: unknown;
  createdAt: Date;
};

export async function GET(req: Request) {
  const auth = requireAdmin(req);
  if (auth) return auth;

  const { searchParams } = new URL(req.url);
  const table = searchParams.get("table") || null;
  const action = searchParams.get("action") || null;
  const q = searchParams.get("q") || null;

  const rows = await prisma.$queryRaw<Row[]>`
    SELECT id, "user_id" AS "userId", action, "table_name" AS "tableName", "record_id" AS "recordId", before, after, "created_at" AS "createdAt"
    FROM "audit_log"
    WHERE (${table}::text IS NULL OR "table_name" = ${table})
      AND (${action}::text IS NULL OR action = ${action})
      AND (${q}::text IS NULL OR action ILIKE '%' || ${q} || '%' OR "table_name" ILIKE '%' || ${q} || '%' OR "record_id" ILIKE '%' || ${q} || '%')
    ORDER BY "created_at" DESC
    LIMIT 200
  `;

  return NextResponse.json({ entries: rows });
}
