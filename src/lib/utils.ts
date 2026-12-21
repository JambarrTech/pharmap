import type { ChipTone, Filter, IndexedPlace, ScreenId, TabId } from "./types";

export const tel = (t: string) => "tel:+221" + t.replace(/\D/g, "");

export const maps = (n: string) =>
  "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(n + " Tivaouane");

export const meters = (d: string) => {
  const n = parseFloat(d.replace(",", "."));
  return /km/.test(d) ? n * 1000 : n;
};

export function formatDistance(distanceM: number): string {
  if (distanceM >= 1000) {
    const km = distanceM / 1000;
    return (Number.isInteger(km) ? String(km) : km.toFixed(1).replace(".", ",")) + " km";
  }
  return Math.round(distanceM) + " m";
}

export type LatLng = { lat: number; lng: number };

/** Distance à vol d'oiseau en mètres (formule de haversine). */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Distance d'un lieu depuis la position de l'utilisateur si connue, sinon distance stockée. */
export function placeDistance(p: IndexedPlace, pos: LatLng | null): { text: string; m: number } {
  if (pos && p.lat != null && p.lng != null) {
    const m = distanceMeters(pos, { lat: p.lat, lng: p.lng });
    return { text: formatDistance(m), m };
  }
  return { text: p.d, m: meters(p.d) };
}

/** Trie des lieux du plus proche au plus loin. */
export function sortByProximity(places: IndexedPlace[], pos: LatLng | null): IndexedPlace[] {
  return [...places].sort((a, b) => placeDistance(a, pos).m - placeDistance(b, pos).m);
}

export const addDays = (now: Date, i: number) => new Date(now.getTime() + i * 864e5);

export const dayLabel = (now: Date, i: number) =>
  addDays(now, i).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

/** Plage d'ouverture effective d'un lieu (null = toujours ouvert). */
export function openRange(p: IndexedPlace): [number, number] | null {
  if (p.a) return null;
  if (p.o != null && p.c != null) return [p.o, p.c];
  return p.k === "ph" ? [8, 22] : p.k === "cs" ? [8, 17] : null;
}

export function hoursLabel(p: IndexedPlace): string {
  const r = openRange(p);
  return r ? `${r[0]}h – ${r[1]}h` : "Ouvert 24h/24";
}

export function chipState(p: IndexedPlace, G: number[], H: number): { tone: ChipTone; text: string } {
  if (G[0] === p.i) return { tone: "gd", text: "De garde · 24h/24" };
  const r = openRange(p);
  if (!r) return { tone: "ok", text: "Ouvert 24h/24" };
  if (H >= r[0] && H < r[1]) return { tone: "ok", text: "Ouvert · jusqu'à " + r[1] + "h" };
  return { tone: "no", text: "Fermé · ouvre à " + r[0] + "h" };
}

export const isOpen = (p: IndexedPlace, G: number[], H: number) => {
  if (G[0] === p.i) return true;
  const r = openRange(p);
  if (!r) return true;
  return H >= r[0] && H < r[1];
};

export function filterPlaces(places: IndexedPlace[], F: Filter, Q: string, G: number[]): IndexedPlace[] {
  return places.filter(
    (p) =>
      (F === "all" || (F === "garde" ? G[0] === p.i : p.k === F)) &&
      (!Q || (p.n + p.q).toLowerCase().includes(Q)),
  );
}

export const tabOf = (s: ScreenId): TabId =>
  s === "admin" ? "gardes" : s === "urgences" ? "home" : s === "fiche" ? "home" : s;
