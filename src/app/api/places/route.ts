import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { codeToKind, placeToUi } from "@/lib/format";
import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import type { Kind } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const all = searchParams.get("all") === "1";
  const places = await prisma.place.findMany({ where: all ? undefined : { active: true }, orderBy: { id: "asc" } });
  return NextResponse.json({ places: places.map(placeToUi) });
}

type Body = {
  name?: string;
  kind?: Kind;
  district?: string;
  phone?: string;
  mapX?: number;
  mapY?: number;
  distanceM?: number;
  services?: string;
  openHour?: number | null;
  closeHour?: number | null;
  alwaysOpen?: boolean;
  lat?: number | null;
  lng?: number | null;
  active?: boolean;
};

function parseBody(body: Body) {
  if (!body.name || !body.kind || !body.district || !body.phone) return null;
  return {
    name: body.name.trim(),
    kind: codeToKind(body.kind),
    district: body.district.trim(),
    phone: body.phone.trim(),
    mapX: Number(body.mapX ?? 50),
    mapY: Number(body.mapY ?? 50),
    distanceM: Math.max(0, Math.round(Number(body.distanceM ?? 0))),
    services: (body.services ?? "").trim(),
    openHour: body.alwaysOpen ? null : (body.openHour ?? null),
    closeHour: body.alwaysOpen ? null : (body.closeHour ?? null),
    alwaysOpen: Boolean(body.alwaysOpen),
    lat: body.lat ?? null,
    lng: body.lng ?? null,
    active: body.active ?? true,
  };
}

export async function POST(req: Request) {
  const auth = requireAdmin(req);
  if (auth) return auth;
  const body = (await req.json().catch(() => null)) as Body | null;
  if (!body) return NextResponse.json({ error: "invalid body" }, { status: 400 });
  const data = parseBody(body);
  if (!data) return NextResponse.json({ error: "name, kind, district, phone required" }, { status: 400 });
  const place = await prisma.place.create({ data });
  await audit({ action: "create", tableName: "Place", recordId: place.id, after: place });
  return NextResponse.json({ place: placeToUi(place) }, { status: 201 });
}
