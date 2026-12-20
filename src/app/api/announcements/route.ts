import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { announcementToUi } from "@/lib/format";

export async function GET() {
  const announcements = await prisma.announcement.findMany({ where: { active: true }, orderBy: { id: "asc" } });
  return NextResponse.json({ announcements: announcements.map(announcementToUi) });
}
