import { prisma } from "@/lib/db";
import { announcementToUi, placeToUi } from "@/lib/format";
import type { Announcement, IndexedPlace } from "@/lib/types";

export type BootstrapData = { places: IndexedPlace[]; announcements: Announcement[]; gardes: (number | null)[] };

function startOfTodayUtc() {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

export async function getBootstrap(): Promise<BootstrapData> {
  const base = startOfTodayUtc();
  const end = new Date(base.getTime() + 7 * 86400000);

  const [places, announcements, gardes] = await Promise.all([
    prisma.place.findMany({ where: { active: true }, orderBy: { id: "asc" } }),
    prisma.announcement.findMany({ where: { active: true }, orderBy: { id: "asc" } }),
    prisma.garde.findMany({ where: { date: { gte: base, lt: end } }, orderBy: { date: "asc" } }),
  ]);

  const gardeByDate = new Map(gardes.map((g) => [g.date.toISOString().slice(0, 10), g.placeId]));
  const gardeIds: (number | null)[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(base.getTime() + i * 86400000).toISOString().slice(0, 10);
    gardeIds.push(gardeByDate.get(d) ?? null);
  }

  return {
    places: places.map(placeToUi),
    announcements: announcements.map(announcementToUi),
    gardes: gardeIds,
  };
}
