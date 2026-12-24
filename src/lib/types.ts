export type Kind = "ph" | "cs" | "ho";

export interface Place {
  /** nom */
  n: string;
  /** type : pharmacie, centre de santé, hôpital */
  k: Kind;
  /** quartier */
  q: string;
  /** téléphone */
  t: string;
  /** position de l’épingle sur la carte, en % */
  x: number;
  y: number;
  /** distance affichée */
  d: string;
  /** services */
  s: string;
  /** heure d'ouverture (null si 24h/24) */
  o: number | null;
  /** heure de fermeture (null si 24h/24) */
  c: number | null;
  /** ouvert 24h/24 */
  a: boolean;
  /** horaires par jour de la semaine (0=dimanche … 6=samedi), null = 24h/24 */
  hours?: Record<number, [number, number] | null>;
  /** coordonnées réelles (si connues) */
  lat: number | null;
  lng: number | null;
  active?: boolean;
  distanceM?: number;
}

export type IndexedPlace = Place & { i: number };

export type Filter = "all" | "garde" | "ph" | "cs" | "ho";

export type ScreenId = "home" | "carte" | "agent" | "gardes" | "urgences" | "fiche";

export type TabId = "home" | "carte" | "gardes" | "agent";

export type AnnouncementIcon = "shield" | "flask" | "drop";

export interface Announcement {
  /** id annonce */
  id: number;
  /** index du lieu lié */
  i: number;
  tag: string;
  t: string;
  x: string;
  c1: string;
  c2: string;
  icon: AnnouncementIcon;
  active?: boolean;
}

export type ChatAction = { l: string; u: string } | { l: string; f: number };

export interface BotReply {
  h: string;
  b?: ChatAction[];
}

export type ChatMessage =
  | { id: number; kind: "user"; text: string }
  | { id: number; kind: "bot"; text: string; actions?: ChatAction[] }
  | { id: number; kind: "typing" };

export type ChipTone = "ok" | "no" | "gd";
