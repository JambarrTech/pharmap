export type Mode = "foot" | "car";
export type LatLng = [number, number];
export type Etape = { text: string; distance: number };
export type Itineraire = { points: LatLng[]; distance: number; duration: number; steps: Etape[] };

export class ItineraireError extends Error {
  constructor(
    public code: "position" | "reseau" | "quota" | "introuvable" | "indisponible",
    message: string
  ) {
    super(message);
  }
}

export function getPosition(): Promise<LatLng> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      return reject(new ItineraireError("position", "La position n’est pas disponible sur cet appareil."));
    }
    navigator.geolocation.getCurrentPosition(
      (p) => resolve([p.coords.latitude, p.coords.longitude]),
      () => reject(new ItineraireError("position", "Active la position pour voir le trajet.")),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  });
}

export async function fetchItineraire(from: LatLng, to: LatLng, mode: Mode): Promise<Itineraire> {
  let r: Response;
  try {
    r = await fetch(`/api/itineraire?from=${from.join(",")}&to=${to.join(",")}&mode=${mode}`, { cache: "no-store" });
  } catch {
    throw new ItineraireError("reseau", "Pas de connexion. Réessaie plus tard.");
  }
  const body = await r.json().catch(() => null) as { error?: string } | null;
  if (r.status === 429) throw new ItineraireError("quota", body?.error || "Le trajet est indisponible pour le moment.");
  if (r.status === 404) throw new ItineraireError("introuvable", body?.error || "Aucun trajet trouvé vers cette adresse.");
  if (!r.ok || !body) throw new ItineraireError("indisponible", body?.error || "Le trajet est indisponible pour le moment.");
  return body as Itineraire;
}

export const formatDuree = (s: number) =>
  s < 60 ? "moins d’1 min" : s < 3600 ? `${Math.round(s / 60)} min` : `${Math.floor(s / 3600)} h ${String(Math.round((s % 3600) / 60)).padStart(2, "0")}`;

export const formatDistance = (m: number) =>
  m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(1).replace(".", ",")} km`;

export const lienGoogleMaps = (to: LatLng, mode: Mode) =>
  `https://www.google.com/maps/dir/?api=1&destination=${to[0]},${to[1]}&travelmode=${mode === "car" ? "driving" : "walking"}`;
