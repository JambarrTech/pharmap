import type { Announcement, ChatMessage, Kind, Place } from "./types";

export const P: Place[] = [
  { n: "Pharmacie du Centre", k: "ph", q: "Centre-ville", t: "77 000 00 00", x: 49, y: 42, d: "350 m", s: "Médicaments, conseils, tests rapides" },
  { n: "Pharmacie de la Gare", k: "ph", q: "Quartier de la Gare", t: "77 000 00 01", x: 22, y: 34, d: "1,2 km", s: "Médicaments, matériel médical" },
  { n: "Pharmacie du Marché", k: "ph", q: "Marché central", t: "77 000 00 02", x: 74, y: 32, d: "900 m", s: "Médicaments, produits de soin" },
  { n: "Pharmacie des Baobabs", k: "ph", q: "Quartier Nord", t: "77 000 00 03", x: 62, y: 64, d: "2,1 km", s: "Médicaments, conseils" },
  { n: "Centre de santé [Nom]", k: "cs", q: "Quartier [Nom]", t: "77 000 00 04", x: 20, y: 62, d: "1,6 km", s: "Consultations, vaccination, soins de base" },
  { n: "Hôpital de Tivaouane", k: "ho", q: "Route de Thiès", t: "77 000 00 05", x: 82, y: 68, d: "2,8 km", s: "Urgences, hospitalisation, maternité" },
];

export const KL: Record<Kind, string> = { ph: "Pharmacie", cs: "Centre de santé", ho: "Hôpital" };

/** couleur de l’épingle (face) */
export const KC: Record<Kind, string> = { ph: "#0FA66B", cs: "#E8432E", ho: "#E8432E" };

/** couleur de l’épingle (épaisseur / ombre) */
export const KD: Record<Kind, string> = { ph: "#087A50", cs: "#B52E1C", ho: "#B52E1C" };

/** horaires affichés fiche */
export const HR: Record<Kind, string> = { ph: "8h – 22h", cs: "8h – 17h", ho: "Ouvert 24h/24" };

/** plages d’ouverture (heure de début, heure de fin) — l’hôpital est toujours ouvert */
export const OP: Record<"ph" | "cs", [number, number]> = { ph: [8, 22], cs: [8, 17] };

/** pharmacie de garde pour chacun des 7 prochains jours (index dans P) */
export const INITIAL_GARDES: number[] = [0, 1, 2, 3, 0, 1, 2];

export const A: Announcement[] = [
  { i: 4, tag: "Vaccination", t: "Vaccination gratuite des enfants", x: "Chaque mercredi, de 8h à 12h.", c1: "#18B07A", c2: "#0B7A53", icon: "shield" },
  { i: 0, tag: "Dépistage", t: "Test de glycémie gratuit", x: "Ce samedi, de 9h à 13h, sans rendez-vous.", c1: "#27AFC4", c2: "#10667F", icon: "flask" },
  { i: 5, tag: "Don du sang", t: "Collecte de sang à l’hôpital", x: "Jeudi prochain, de 9h à 15h.", c1: "#EE6049", c2: "#B82E1B", icon: "drop" },
];

export const SUG = ["Pharmacie de garde", "Ouvert maintenant", "Le plus proche", "Numéros d’urgence"];

export const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 1,
    kind: "bot",
    text: "Bonjour ! Moi, c’est Awa. Je peux te trouver la pharmacie de garde, un lieu ouvert maintenant ou le plus proche de toi.",
  },
];

/** onglets de la barre de navigation (l’icône d’Awa est gérée par le composant NavBar) */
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
