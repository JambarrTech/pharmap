import type { BotReply, ChipTone, Filter, IndexedPlace, ScreenId, TabId } from "./types";

export const tel = (t: string) => "tel:+221" + t.replace(/\D/g, "");

export const maps = (n: string) =>
  "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(n + " Tivaouane");

export const meters = (d: string) => {
  const n = parseFloat(d.replace(",", "."));
  return /km/.test(d) ? n * 1000 : n;
};

export const addDays = (now: Date, i: number) => new Date(now.getTime() + i * 864e5);

export const dayLabel = (now: Date, i: number) =>
  addDays(now, i).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

const HOURS: Record<string, [number, number]> = { ph: [8, 22], cs: [8, 17] };

export function chipState(p: IndexedPlace, G: number[], H: number): { tone: ChipTone; text: string } {
  if (G[0] === p.i) return { tone: "gd", text: "De garde · 24h/24" };
  if (p.k === "ho") return { tone: "ok", text: "Ouvert 24h/24" };
  const o = HOURS[p.k];
  if (H >= o[0] && H < o[1]) return { tone: "ok", text: "Ouvert · jusqu'à " + o[1] + "h" };
  return { tone: "no", text: "Fermé · ouvre à " + o[0] + "h" };
}

export const isOpen = (p: IndexedPlace, G: number[], H: number) => {
  if (G[0] === p.i || p.k === "ho") return true;
  const o = HOURS[p.k];
  return H >= o[0] && H < o[1];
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
