import { NextRequest, NextResponse } from "next/server";
import { clientIp, rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

function haversineM(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371000;
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

const OSRM = { foot: "routed-foot", car: "routed-car" } as const;
type Mode = keyof typeof OSRM;

const cache = new Map<string, { at: number; data: unknown }>();
const TTL = 5 * 60 * 1000;
const MAX_ENTRIES = 200;

function parse(v: string | null) {
  const [lat, lng] = (v ?? "").split(",").map(Number);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

export async function GET(req: NextRequest) {
  const lim = await rateLimit(`itineraire:${clientIp(req)}`, 60, 60_000);
  if (!lim.ok) return NextResponse.json({ error: "rate_limited" }, { status: 429, headers: { ...NO_STORE, "Retry-After": String(lim.retryAfter) } });
  const sp = req.nextUrl.searchParams;
  const from = parse(sp.get("from"));
  const to = parse(sp.get("to"));
  const mode: Mode = sp.get("mode") === "car" ? "car" : "foot";

  if (!from || !to) {
    return NextResponse.json({ error: "Coordonn�es invalides" }, { status: 400, headers: NO_STORE });
  }

  const cacheKey = [mode, from.lat.toFixed(4), from.lng.toFixed(4), to.lat.toFixed(4), to.lng.toFixed(4)].join("|");
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.at < TTL) return NextResponse.json(hit.data, { headers: NO_STORE });

  let res: Response;
  try {
    const osrmUrl = `https://routing.openstreetmap.de/${OSRM[mode]}/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson&steps=true`;
    res = await fetch(osrmUrl, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ error: "Trajet indisponible" }, { status: 504, headers: NO_STORE });
  }

  if (!res.ok) {
    if (res.status === 429) return NextResponse.json({ error: "Quota dépassé" }, { status: 429 });
    if (res.status === 400 || res.status === 404) {
      const body = await res.json().catch(() => null) as { code?: string } | null;
      if (body?.code === "NoRoute") return NextResponse.json({ error: "Aucun trajet routier trouvé entre votre position et ce lieu." }, { status: 404 });
      return NextResponse.json({ error: "Aucun trajet trouvé" }, { status: 404 });
    }
    return NextResponse.json({ error: "Trajet indisponible" }, { status: 502, headers: NO_STORE });
  }

  const json = await res.json();
  if (json?.code && json.code !== "Ok") {
    if (json.code === "NoRoute") {
      const far = haversineM(from, to) > 50000;
      return NextResponse.json({
        error: far
          ? "Votre position est trop loin de Tivaouane pour calculer un trajet routier."
          : "Aucun trajet routier trouvé entre votre position et ce lieu.",
      }, { status: 404 });
    }
    return NextResponse.json({ error: "Aucun trajet trouvé" }, { status: 404 });
  }
  const route = json?.routes?.[0];
  const coords = route?.geometry?.coordinates;
  if (!route || !Array.isArray(coords) || coords.length < 2) {
    return NextResponse.json({ error: "Aucun trajet trouvé" }, { status: 404 });
  }

  const data = {
    points: (coords as number[][]).map(([lng, lat]) => [lat, lng]),
    distance: Number(route.distance) || 0, // mètres
    duration: Number(route.duration) || 0, // secondes
    steps: (route.legs?.[0]?.steps ?? [])
      .map((s: { maneuver?: { type?: string; modifier?: string; exit?: number }; name?: string; distance?: number }) => {
        const type = String(s.maneuver?.type ?? "").toLowerCase();
        if (type === "arrive") return { text: "Vous êtes arrivé", distance: Number(s.distance) || 0 };
        const name = String(s.name ?? "").trim();
        const mod = String(s.maneuver?.modifier ?? "").toLowerCase();
        const action =
          type === "depart" ? "Partir" :
          type === "roundabout" || type === "rotary" ? `Au rond-point, prendre la sortie ${s.maneuver?.exit ?? 1}` :
          mod.includes("right") ? "Tourner à droite" :
          mod.includes("left") ? "Tourner à gauche" :
          mod.includes("straight") ? "Continuer tout droit" :
          mod.includes("uturn") ? "Faire demi-tour" :
          "Continuer";
        return { text: name && !action.startsWith("Au rond-point") ? `${action} sur ${name}` : action, distance: Number(s.distance) || 0 };
      })
      .filter((s: { text: string }) => s.text),
  };

  if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value as string);
  cache.set(cacheKey, { at: Date.now(), data });
  return NextResponse.json(data, { headers: NO_STORE });
}

