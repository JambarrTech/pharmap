import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";

export const dynamic = "force-dynamic";

function startOfTodayUtc() {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

export async function GET() {
  const base = startOfTodayUtc();
  const end = new Date(base.getTime() + 7 * 86400000);
  const gardes = await prisma.garde.findMany({ where: { date: { gte: base, lt: end } }, orderBy: { date: "asc" }, include: { place: true } });
  const byDate = new Map(gardes.map((g) => [g.date.toISOString().slice(0, 10), g]));
  const out = [];
  for (let i = 0; i < 7; i++) {
    const date = new Date(base.getTime() + i * 86400000);
    const key = date.toISOString().slice(0, 10);
    const g = byDate.get(key);
    out.push({ date: key, placeId: g?.placeId ?? null, placeName: g?.place?.name ?? null });
  }
  return NextResponse.json({ gardes: out });
}

export async function PUT(req: Request) {
  const auth = requireAdmin(req);
  if (auth) return auth;
  const body = await req.json().catch(() => null) as { dayIndex?: number; placeId?: number; adminPassword?: string } | null;
  if (!body || typeof body.dayIndex !== "number" || typeof body.placeId !== "number") {
    return NextResponse.json({ error: "dayIndex and placeId required" }, { status: 400 });
  }
  // Compat: ancien client envoyait le mot de passe dans le body.
  const expected = process.env.ADMIN_PASSWORD;
  if (expected) {
    const given = req.headers.get("x-admin-password") || body.adminPassword || "";
    if (given !== expected) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const base = startOfTodayUtc();
  const date = new Date(base.getTime() + body.dayIndex * 86400000);
  const place = await prisma.place.findUnique({ where: { id: body.placeId } });
  if (!place || place.kind !== "PHARMACY") {
    return NextResponse.json({ error: "invalid pharmacy" }, { status: 400 });
  }
  const before = await prisma.garde.findUnique({ where: { date } });
  const garde = await prisma.garde.upsert({
    where: { date },
    update: { placeId: body.placeId },
    create: { date, placeId: body.placeId },
  });
  await audit({ action: before ? "update" : "create", tableName: "Garde", recordId: garde.id, before, after: garde });
  return NextResponse.json({ ok: true, garde: { date: garde.date.toISOString().slice(0, 10), placeId: garde.placeId } });
}
