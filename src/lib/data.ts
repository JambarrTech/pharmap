import type { Kind } from "./types";

export const KL: Record<Kind, string> = { ph: "Pharmacie", cs: "Centre de santé", ho: "Hôpital" };

/** couleur de l'épingle (face) */
export const KC: Record<Kind, string> = { ph: "#0FA66B", cs: "#E8432E", ho: "#E8432E" };

/** couleur de l'épingle (épaisseur / ombre) */
export const KD: Record<Kind, string> = { ph: "#087A50", cs: "#B52E1C", ho: "#B52E1C" };

/** horaires affichés fiche */
export const HR: Record<Kind, string> = { ph: "8h – 22h", cs: "8h – 17h", ho: "Ouvert 24h/24" };

export const SUG = ["Pharmacie de garde", "Ouvert maintenant", "Le plus proche", "Numéros d'urgence"];

export const INITIAL_MESSAGES = [
  {
    id: 1 as const,
    kind: "bot" as const,
    text: "Bonjour ! Moi, c'est Awa. Je peux te trouver la pharmacie de garde, un lieu ouvert maintenant ou le plus proche de toi.",
  },
];

export const NAV_LABELS = [
  ["home", "Accueil"],
  ["carte", "Carte"],
  ["gardes", "Gardes"],
  ["agent", "Awa"],
] as const;

export const FILTER_CHIPS = [
  ["all", "Toutes"],
  ["garde", "De garde"],
  ["ph", "Pharmacies"],
  ["cs", "Santé"],
] as const;

export const URGENCE_NUMBERS = [
  { name: "SAMU", num: "1515" },
  { name: "Pompiers", num: "18" },
  { name: "Police", num: "17" },
] as const;
