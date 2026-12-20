import { OP, P } from "./data";
import type { BotReply, ChipTone, Filter, IndexedPlace, ScreenId, TabId } from "./types";

export const tel = (t: string) => "tel:+221" + t.replace(/\D/g, "");

export const maps = (n: string) =>
  "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(n + " Tivaouane");

/** « 350 m » → 350 ; « 1,2 km » → 1200 */
export const meters = (d: string) => {
  const n = parseFloat(d.replace(",", "."));
  return /km/.test(d) ? n * 1000 : n;
};

/** date du i-ème jour à partir de maintenant */
export const addDays = (now: Date, i: number) => new Date(now.getTime() + i * 864e5);

/** « samedi 19 décembre » */
export const dayLabel = (now: Date, i: number) =>
  addDays(now, i).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

/** Statut d’ouverture affiché dans la pastille (chip) d’un lieu. */
export function chipState(i: number, G: number[], H: number): { tone: ChipTone; text: string } {
  const p = P[i];
  if (G[0] === i) return { tone: "gd", text: "De garde · 24h/24" };
  if (p.k === "ho") return { tone: "ok", text: "Ouvert 24h/24" };
  const o = OP[p.k];
  if (H >= o[0] && H < o[1]) return { tone: "ok", text: "Ouvert · jusqu’à " + o[1] + "h" };
  return { tone: "no", text: "Fermé · ouvre à " + o[0] + "h" };
}

export const isOpen = (i: number, G: number[], H: number) => {
  const p = P[i];
  if (G[0] === i || p.k === "ho") return true;
  const o = OP[p.k];
  return H >= o[0] && H < o[1];
};

/** Lieux visibles sur la carte selon le filtre (F) et la recherche (Q). */
export function filterPlaces(F: Filter, Q: string, G: number[]): IndexedPlace[] {
  return P.map((p, i) => ({ ...p, i })).filter(
    (p) =>
      (F === "all" || (F === "garde" ? G[0] === p.i : p.k === F)) &&
      (!Q || (p.n + p.q).toLowerCase().includes(Q)),
  );
}

/** L’onglet allumé dans la barre pour un écran donné. */
export const tabOf = (s: ScreenId): TabId =>
  s === "admin" ? "gardes" : s === "urgences" ? "home" : s === "fiche" ? "home" : s;

/** Réponses d’exemple d’Awa (mots-clés) — à remplacer plus tard par l’appel à l’API. */
export function reply(q: string, G: number[], H: number): BotReply {
  const t = q.toLowerCase();

  if (/urgen|samu|pompier|police|secours|ambulance/.test(t)) {
    return {
      h: "Appelle d’abord, puis rends-toi sur place. Les appels sont gratuits : SAMU 1515, Pompiers 18, Police 17.",
      b: [
        { l: "Appeler le SAMU", u: "tel:1515" },
        { l: "Pompiers", u: "tel:18" },
        { l: "Police", u: "tel:17" },
      ],
    };
  }

  if (/gard/.test(t)) {
    const p = P[G[0]];
    return {
      h: `Aujourd’hui, la pharmacie de garde est ${p.n} (${p.q}), ouverte 24h/24.`,
      b: [
        { l: "Appeler", u: tel(p.t) },
        { l: "Voir la fiche", f: G[0] },
      ],
    };
  }

  if (/ouvert|maintenant|ouvre/.test(t)) {
    const L = P.map((_, i) => i).filter((i) => isOpen(i, G, H));
    return {
      h: "Ouverts en ce moment : " + L.map((i) => P[i].n).join(", ") + ".",
      b: L.slice(0, 3).map((i) => ({ l: P[i].n, f: i })),
    };
  }

  if (/proche|près|pres|distance|autour/.test(t)) {
    const i = P.map((_, k) => k).sort((a, b) => meters(P[a].d) - meters(P[b].d))[0];
    const p = P[i];
    return {
      h: `La plus proche est ${p.n}, à ${p.d}. ${isOpen(i, G, H) ? "Elle est ouverte en ce moment." : "Elle est fermée en ce moment."}`,
      b: [
        { l: "Itinéraire", u: maps(p.n) },
        { l: "Voir la fiche", f: i },
      ],
    };
  }

  if (/hôpital|hopital/.test(t)) {
    const i = P.findIndex((p) => p.k === "ho");
    const p = P[i];
    return {
      h: `${p.n} est ouvert 24h/24 (${p.q}, à ${p.d}).`,
      b: [
        { l: "Appeler", u: tel(p.t) },
        { l: "Voir la fiche", f: i },
      ],
    };
  }

  return {
    h: "Je peux t’aider à trouver la pharmacie de garde, un lieu ouvert maintenant, le plus proche de toi ou les numéros d’urgence.",
  };
}
