import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { placeToUi } from "@/lib/format";

export async function GET() {
  const places = await prisma.place.findMany({ where: { active: true }, orderBy: { id: "asc" } });
  return NextResponse.json({ places: places.map(placeToUi) });
}
