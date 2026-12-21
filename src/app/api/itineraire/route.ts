import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const PROFILES = { foot: "foot-walking", car: "driving-car" } as const;
type Mode = keyof typeof PROFILES;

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
  const apiKey = process.env.ORS_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "Service non configuré" }, { status: 500 });
  }

  const sp = req.nextUrl.searchParams;
  const from = parse(sp.get("from"));
  const to = parse(sp.get("to"));
  const mode: Mode = sp.get("mode") === "car" ? "car" : "foot";

  if (!from || !to) {
    return NextResponse.json({ error: "Coordonnées invalides" }, { status: 400 });
  }

  const cacheKey = [mode, from.lat.toFixed(4), from.lng.toFixed(4), to.lat.toFixed(4), to.lng.toFixed(4)].join("|");
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.at < TTL) return NextResponse.json(hit.data);

  let res: Response;
  try {
    res = await fetch(
      `https://api.openrouteservice.org/v2/directions/${PROFILES[mode]}/geojson`,
      {
        method: "POST",
        headers: { Authorization: apiKey, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          coordinates: [[from.lng, from.lat], [to.lng, to.lat]], // [longitude, latitude]
          language: "fr",
        }),
        signal: AbortSignal.timeout(10000),
        cache: "no-store",
      }
    );
  } catch {
    return NextResponse.json({ error: "Trajet indisponible" }, { status: 504 });
  }

  if (!res.ok) {
    const errBody = await res.json().catch(() => null) as { error?: { message?: string; code?: number } | string } | null;
    const orsMsg = typeof errBody?.error === "string" ? errBody.error : errBody?.error?.message;
    if (res.status === 429) {
      return NextResponse.json({ error: "Quota dépassé" }, { status: 429 });
    }
    if (res.status === 404) {
      return NextResponse.json({ error: "Aucun trajet trouvé" }, { status: 404 });
    }
    if (res.status === 400) {
      return NextResponse.json({ error: orsMsg || "Aucun trajet trouvé" }, { status: 400 });
    }
    if (res.status === 401 || res.status === 403) {
      return NextResponse.json({ error: "Clé itinéraire invalide ou absente" }, { status: 500 });
    }
    return NextResponse.json({ error: orsMsg || "Trajet indisponible" }, { status: 502 });
  }

  const json = await res.json();
  const f = json?.features?.[0];
  const coords = f?.geometry?.coordinates;
  const summary = f?.properties?.summary;
  if (!f || !Array.isArray(coords) || !summary) {
    return NextResponse.json({ error: "Trajet indisponible" }, { status: 502 });
  }

  const data = {
    points: (coords as number[][]).map(([lng, lat]) => [lat, lng]),
    distance: Number(summary.distance) || 0, // mètres
    duration: Number(summary.duration) || 0, // secondes
    steps: (f.properties.segments?.[0]?.steps ?? []).map(
      (s: { instruction?: string; distance?: number }) => ({
        text: String(s.instruction ?? ""),
        distance: Number(s.distance) || 0,
      })
    ),
  };

  if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value as string);
  cache.set(cacheKey, { at: Date.now(), data });
  return NextResponse.json(data);
}
