import { NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { placeToUi, type HoursMap } from "@/lib/format";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { getHoursMaps, placeFields } from "@/lib/queries";
import { dakarDateKey, dakarHour, dayOfWeekIso } from "@/lib/time";
import { isRecord, numIn, readJsonBody, strLen } from "@/lib/validate";
import { assertSameOrigin } from "@/server/request-security";
import { isOpen, maps, placeDistance, sortByProximity, tel, type LatLng } from "@/lib/utils";
import type { BotReply, IndexedPlace } from "@/lib/types";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

function reply(q: string, places: IndexedPlace[], G0: number | null, H: number, day: number, pos: LatLng | null): BotReply {
  const t = q.toLowerCase();
  const byId = new Map(places.map((p) => [p.i, p]));
  const hoursOf = (p: IndexedPlace) => p.hours?.[day] ?? null;
  const hoursText = (p: IndexedPlace) => {
    const h = hoursOf(p);
    return h ? `ouverte de ${String(h[0]).padStart(2, "0")}h à ${String(h[1]).padStart(2, "0")}h` : "24h/24";
  };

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
      h: `Aujourd'hui, la pharmacie de garde est ${p.n} (${p.q}), ${hoursText(p)}.`,
      b: [
        { l: "Appeler", u: tel(p.t) },
        { l: "Voir la fiche", f: p.i },
      ],
    };
  }

  if (/ouvert|maintenant|ouvre/.test(t)) {
    const L = places.filter((p) => isOpen(p, H, day));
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
      h: `Le plus proche est ${p.n}, à ${d}. ${isOpen(p, H, day) ? "Il est ouvert en ce moment." : "Il est fermé en ce moment."}`,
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
      h: `${p.n} (${p.q}, à ${placeDistance(p, pos).text}), ${hoursText(p)}.`,
      b: [
        { l: "Appeler", u: tel(p.t) },
        { l: "Voir la fiche", f: p.i },
      ],
    };
  }

  return { h: "Je peux t'aider à trouver la pharmacie de garde, un lieu ouvert maintenant, le plus proche de toi ou les numéros d'urgence." };
}

export async function POST(req: Request) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;
  const lim = await rateLimit(`chat:${clientIp(req)}`, 30, 60_000);
  if (!lim.ok) return NextResponse.json({ error: "rate_limited" }, { status: 429, headers: { ...NO_STORE, "Retry-After": String(lim.retryAfter) } });
  const body = await readJsonBody(req, 2048);
  if (!isRecord(body) || !strLen(body.message, 1, 500)) {
    return NextResponse.json({ error: "message required" }, { status: 400, headers: NO_STORE });
  }
  const message = (body.message as string).trim();
  const pos = isRecord(body.pos) && numIn(body.pos.lat, -90, 90) && numIn(body.pos.lng, -180, 180)
    ? { lat: body.pos.lat as number, lng: body.pos.lng as number }
    : null;

  const db = getDb();
  const today = dakarDateKey();
  const day = dayOfWeekIso(today);
  const H = dakarHour();
  const [places, hourRows, duty] = await Promise.all([
    db.select(placeFields).from(schema.places).where(eq(schema.places.status, "published")).orderBy(asc(schema.places.id)),
    getHoursMaps(),
    db
      .select({ placeId: schema.dutySchedule.placeId })
      .from(schema.dutySchedule)
      .where(and(eq(schema.dutySchedule.date, today), eq(schema.dutySchedule.status, "published")))
      .limit(1),
  ]);
  const uiPlaces: IndexedPlace[] = places.map((p) => placeToUi(p, (hourRows.get(p.id) ?? {}) as HoursMap, day));
  return NextResponse.json({ reply: reply(message, uiPlaces, duty[0]?.placeId ?? null, H, day, pos) }, { headers: NO_STORE });
}
