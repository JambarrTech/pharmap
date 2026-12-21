import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { announcementToUi, placeToUi } from "@/lib/format";

export const dynamic = "force-dynamic";

function startOfTodayUtc() {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

export async function GET() {
  const base = startOfTodayUtc();
  const end = new Date(base.getTime() + 7 * 86400000);

  const [places, announcements, gardes] = await Promise.all([
    prisma.place.findMany({ where: { active: true }, orderBy: { id: "asc" } }),
    prisma.announcement.findMany({ where: { active: true }, orderBy: { id: "asc" } }),
    prisma.garde.findMany({ where: { date: { gte: base, lt: end } }, orderBy: { date: "asc" } }),
  ]);

  // Map each of the next 7 days to a placeId (null if missing).
  const gardeByDate = new Map(gardes.map((g) => [g.date.toISOString().slice(0, 10), g.placeId]));
  const gardeIds: (number | null)[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(base.getTime() + i * 86400000).toISOString().slice(0, 10);
    gardeIds.push(gardeByDate.get(d) ?? null);
  }

  return NextResponse.json({
    places: places.map(placeToUi),
    announcements: announcements.map(announcementToUi),
    gardes: gardeIds,
    serverHour: new Date().getHours(),
  });
}
