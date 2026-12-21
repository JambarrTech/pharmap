import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { placeToUi } from "@/lib/format";
import { tel, maps, isOpen, placeDistance, sortByProximity, type LatLng } from "@/lib/utils";
import type { BotReply, IndexedPlace } from "@/lib/types";

export const dynamic = "force-dynamic";

function startOfTodayUtc() {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

function reply(q: string, places: IndexedPlace[], G0: number | null, H: number, pos: LatLng | null): BotReply {
  const t = q.toLowerCase();
  const byId = new Map(places.map((p) => [p.i, p]));

  if (/urgen|samu|pompier|police|secours|ambulance/.test(t)) {
    return {
      h: "Appelle d'abord, puis rends-toi sur place. Les appels sont gratuits : SAMU 1515, Pompiers 18, Police 17.",
      b: [
        { l: "Appeler le SAMU", u: "tel:1515" },
        { l: "Pompiers", u: "tel:18" },
        { l: "Police", u: "tel:17" },
      ],
    };
  }

  if (/gard/.test(t)) {
    const p = G0 != null ? byId.get(G0) : null;
    if (!p) return { h: "Aucune pharmacie de garde n'est enregistrée pour aujourd'hui." };
    return {
      h: `Aujourd'hui, la pharmacie de garde est ${p.n} (${p.q}), ouverte 24h/24.`,
      b: [
        { l: "Appeler", u: tel(p.t) },
        { l: "Voir la fiche", f: p.i },
      ],
    };
  }

  if (/ouvert|maintenant|ouvre/.test(t)) {
    const L = places.filter((p) => isOpen(p, G0 != null ? [G0, ...Array(6).fill(G0)] : [0, 0, 0, 0, 0, 0, 0], H));
    return {
      h: L.length ? "Ouverts en ce moment : " + L.map((p) => p.n).join(", ") + "." : "Aucun lieu ouvert en ce moment d'après les horaires connus.",
      b: L.slice(0, 3).map((p) => ({ l: p.n, f: p.i })),
    };
  }

  if (/proche|pr[eè]s|distance|autour/.test(t)) {
    const p = sortByProximity(places, pos)[0];
    if (!p) return { h: "Aucun lieu trouvé." };
    const d = placeDistance(p, pos).text;
    return {
      h: `Le plus proche est ${p.n}, à ${d}. ${isOpen(p, G0 != null ? [G0] : [0], H) ? "Il est ouvert en ce moment." : "Il est fermé en ce moment."}`,
      b: [
        { l: "Itinéraire", u: maps(p.n) },
        { l: "Voir la fiche", f: p.i },
      ],
    };
  }

  if (/h[oô]pital|hopital/.test(t)) {
    const p = places.find((x) => x.k === "ho");
    if (!p) return { h: "Aucun hôpital trouvé." };
    return {
      h: `${p.n} est ouvert 24h/24 (${p.q}, à ${placeDistance(p, pos).text}).`,
      b: [
        { l: "Appeler", u: tel(p.t) },
        { l: "Voir la fiche", f: p.i },
      ],
    };
  }

  return { h: "Je peux t'aider à trouver la pharmacie de garde, un lieu ouvert maintenant, le plus proche de toi ou les numéros d'urgence." };
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null) as { message?: string; pos?: LatLng | null } | null;
  const message = (body?.message || "").trim();
  if (!message) return NextResponse.json({ error: "message required" }, { status: 400 });

  const base = startOfTodayUtc();
  const [places, garde] = await Promise.all([
    prisma.place.findMany({ where: { active: true }, orderBy: { id: "asc" } }),
    prisma.garde.findUnique({ where: { date: base } }),
  ]);
  const H = new Date().getHours();
  const uiPlaces = places.map(placeToUi);
  return NextResponse.json({ reply: reply(message, uiPlaces, garde?.placeId ?? null, H, body?.pos ?? null) });
}
