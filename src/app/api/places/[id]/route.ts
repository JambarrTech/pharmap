import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { codeToKind, placeToUi } from "@/lib/format";
import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import type { Kind } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const n = Number(id);
  if (!Number.isFinite(n)) return NextResponse.json({ error: "invalid id" }, { status: 400 });
  const place = await prisma.place.findUnique({ where: { id: n } });
  if (!place) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ place: placeToUi(place) });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireAdmin(req);
  if (auth) return auth;
  const { id } = await params;
  const n = Number(id);
  if (!Number.isFinite(n)) return NextResponse.json({ error: "invalid id" }, { status: 400 });
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "invalid body" }, { status: 400 });

  const data: Record<string, unknown> = {};
  if (typeof body.name === "string") data.name = body.name.trim();
  if (typeof body.kind === "string") data.kind = codeToKind(body.kind as Kind);
  if (typeof body.district === "string") data.district = body.district.trim();
  if (typeof body.phone === "string") data.phone = body.phone.trim();
  if (typeof body.mapX === "number") data.mapX = body.mapX;
  if (typeof body.mapY === "number") data.mapY = body.mapY;
  if (typeof body.distanceM === "number") data.distanceM = Math.max(0, Math.round(body.distanceM));
  if (typeof body.services === "string") data.services = body.services.trim();
  if (typeof body.openHour === "number" || body.openHour === null) data.openHour = body.openHour;
  if (typeof body.closeHour === "number" || body.closeHour === null) data.closeHour = body.closeHour;
  if (typeof body.alwaysOpen === "boolean") data.alwaysOpen = body.alwaysOpen;
  if (typeof body.lat === "number" || body.lat === null) data.lat = body.lat;
  if (typeof body.lng === "number" || body.lng === null) data.lng = body.lng;
  if (typeof body.active === "boolean") data.active = body.active;

  const before = await prisma.place.findUnique({ where: { id: n } });
  if (!before) return NextResponse.json({ error: "not found" }, { status: 404 });
  const place = await prisma.place.update({ where: { id: n }, data });
  await audit({ action: "update", tableName: "Place", recordId: n, before, after: place });
  return NextResponse.json({ place: placeToUi(place) });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireAdmin(req);
  if (auth) return auth;
  const { id } = await params;
  const n = Number(id);
  if (!Number.isFinite(n)) return NextResponse.json({ error: "invalid id" }, { status: 400 });
  const before = await prisma.place.findUnique({ where: { id: n } });
  if (!before) return NextResponse.json({ error: "not found" }, { status: 404 });
  const place = await prisma.place.update({ where: { id: n }, data: { active: false } });
  await audit({ action: "deactivate", tableName: "Place", recordId: n, before, after: place });
  return NextResponse.json({ ok: true });
}
