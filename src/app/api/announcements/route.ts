import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { announcementToUi, codeToIcon } from "@/lib/format";
import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import type { AnnouncementIcon } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const all = searchParams.get("all") === "1";
  const announcements = await prisma.announcement.findMany({ where: all ? undefined : { active: true }, orderBy: { id: "asc" } });
  return NextResponse.json({ announcements: announcements.map(announcementToUi) });
}

export async function POST(req: Request) {
  const auth = requireAdmin(req);
  if (auth) return auth;
  const body = await req.json().catch(() => null) as {
    placeId?: number; tag?: string; title?: string; detail?: string; color1?: string; color2?: string; icon?: AnnouncementIcon; active?: boolean;
  } | null;
  if (!body?.placeId || !body.tag || !body.title) {
    return NextResponse.json({ error: "placeId, tag, title required" }, { status: 400 });
  }
  const a = await prisma.announcement.create({
    data: {
      placeId: body.placeId,
      tag: body.tag.trim(),
      title: body.title.trim(),
      detail: (body.detail ?? "").trim(),
      color1: body.color1 ?? "#087F5B",
      color2: body.color2 ?? "#064E4A",
      icon: codeToIcon(body.icon ?? "shield"),
      active: body.active ?? true,
    },
  });
  await audit({ action: "create", tableName: "Announcement", recordId: a.id, after: a });
  return NextResponse.json({ announcement: announcementToUi(a) }, { status: 201 });
}
