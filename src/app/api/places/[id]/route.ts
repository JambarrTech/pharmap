import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { placeToUi } from "@/lib/format";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const n = Number(id);
  if (!Number.isFinite(n)) return NextResponse.json({ error: "invalid id" }, { status: 400 });
  const place = await prisma.place.findUnique({ where: { id: n } });
  if (!place) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ place: placeToUi(place) });
}