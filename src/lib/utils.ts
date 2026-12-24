import { dakarDateKey, dayOfWeekIso, dayLabelIso } from "./time";
import type { ChipTone, Filter, IndexedPlace, ScreenId, TabId } from "./types";

export const tel = (t: string) => {
  const digits = t.replace(/\D/g, "");
  if (digits.startsWith("221")) return "tel:+" + digits;
  return "tel:+221" + digits;
};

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
  const m = p.distanceM ?? meters(p.d);
  return { text: p.d, m };
}

/** Trie des lieux du plus proche au plus loin. */
export function sortByProximity(places: IndexedPlace[], pos: LatLng | null): IndexedPlace[] {
  return [...places].sort((a, b) => placeDistance(a, pos).m - placeDistance(b, pos).m);
}

export const addDays = (now: Date, i: number) => new Date(now.getTime() + i * 864e5);

export const dayLabel = (_now: Date, i: number) => dayLabelIso(addDaysIsoFromNow(i));

function addDaysIsoFromNow(i: number): string {
  const iso = dakarDateKey();
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + i);
  return d.toISOString().slice(0, 10);
}

/** Plage d'ouverture d'un lieu pour un jour donné (null = 24h/24). Heure de fin <= heure de début = nuit. */
export function openRange(p: IndexedPlace, day?: number): [number, number] | null {
  const today = dayOfWeekIso(dakarDateKey());
  const d = day ?? today;
  if (p.hours && Object.prototype.hasOwnProperty.call(p.hours, d)) return p.hours[d];
  if (d === today) {
    if (p.a) return null;
    if (p.o != null && p.c != null) return [p.o, p.c];
  }
  return p.k === "ho" ? null : p.k === "ph" ? [8, 22] : [8, 17];
}

export function hoursLabel(p: IndexedPlace, day?: number): string {
  const r = openRange(p, day);
  if (!r) return "Ouvert 24h/24";
  if (r[1] <= r[0]) return `${r[0]}h – ${r[1]}h (+1)`;
  return `${r[0]}h – ${r[1]}h`;
}

export function isOpenAt(p: IndexedPlace, H: number, day = dayOfWeekIso(dakarDateKey())): boolean {
  const r = openRange(p, day);
  if (!r) return true;
  const [o, c] = r;
  if (c > o) return H >= o && H < c;
  if (H >= o || H < c) return true;
  const yesterday = openRange(p, (day + 6) % 7);
  return Boolean(yesterday && yesterday[1] <= yesterday[0] && H < yesterday[1]);
}

/** Le statut d'ouverture découle uniquement des horaires, jamais du fait d'être de garde. */
export const isOpen = (p: IndexedPlace, H: number, day?: number) => isOpenAt(p, H, day);

export function chipState(p: IndexedPlace, G: (number | null)[], H: number, day?: number): { tone: ChipTone; text: string } {
  const d = day ?? dayOfWeekIso(dakarDateKey());
  const open = isOpenAt(p, H, d);
  const onGarde = G[0] === p.i;
  const r = openRange(p, d);
  if (onGarde) {
    if (!open) return { tone: "gd", text: "De garde · fermée" };
    return { tone: "gd", text: r ? `De garde · ${hoursLabel(p, d)}` : "De garde · 24h/24" };
  }
  if (!r) return { tone: "ok", text: "Ouvert 24h/24" };
  if (open) return { tone: "ok", text: `Ouvert · ${hoursLabel(p, d)}` };
  return { tone: "no", text: `Fermé · ouvre à ${r[0]}h` };
}

export function filterPlaces(places: IndexedPlace[], F: Filter, Q: string, G: (number | null)[]): IndexedPlace[] {
  return places.filter(
    (p) =>
      (F === "all" || (F === "garde" ? G[0] === p.i : p.k === F)) &&
      (!Q || (p.n + p.q).toLowerCase().includes(Q)),
  );
}

export const tabOf = (s: ScreenId): TabId =>
  s === "urgences" ? "home" : s === "fiche" ? "home" : s;
