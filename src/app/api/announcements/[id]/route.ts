import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { announcementToUi, codeToIcon } from "@/lib/format";
import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import type { AnnouncementIcon } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireAdmin(req);
  if (auth) return auth;
  const { id } = await params;
  const n = Number(id);
  if (!Number.isFinite(n)) return NextResponse.json({ error: "invalid id" }, { status: 400 });
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "invalid body" }, { status: 400 });
  const data: Record<string, unknown> = {};
  if (typeof body.placeId === "number") data.placeId = body.placeId;
  if (typeof body.tag === "string") data.tag = body.tag.trim();
  if (typeof body.title === "string") data.title = body.title.trim();
  if (typeof body.detail === "string") data.detail = body.detail.trim();
  if (typeof body.color1 === "string") data.color1 = body.color1;
  if (typeof body.color2 === "string") data.color2 = body.color2;
  if (typeof body.icon === "string") data.icon = codeToIcon(body.icon as AnnouncementIcon);
  if (typeof body.active === "boolean") data.active = body.active;
  const before = await prisma.announcement.findUnique({ where: { id: n } });
  if (!before) return NextResponse.json({ error: "not found" }, { status: 404 });
  const a = await prisma.announcement.update({ where: { id: n }, data });
  await audit({ action: "update", tableName: "Announcement", recordId: n, before, after: a });
  return NextResponse.json({ announcement: announcementToUi(a) });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireAdmin(req);
  if (auth) return auth;
  const { id } = await params;
  const n = Number(id);
  if (!Number.isFinite(n)) return NextResponse.json({ error: "invalid id" }, { status: 400 });
  const before = await prisma.announcement.findUnique({ where: { id: n } });
  if (!before) return NextResponse.json({ error: "not found" }, { status: 404 });
  const a = await prisma.announcement.update({ where: { id: n }, data: { active: false } });
  await audit({ action: "deactivate", tableName: "Announcement", recordId: n, before, after: a });
  return NextResponse.json({ ok: true });
}
