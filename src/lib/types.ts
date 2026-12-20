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
}

export type IndexedPlace = Place & { i: number };

export type Filter = "all" | "garde" | "ph" | "cs" | "ho";

export type ScreenId = "home" | "carte" | "agent" | "gardes" | "urgences" | "fiche" | "admin";

export type TabId = "home" | "carte" | "gardes" | "agent";

export type AnnouncementIcon = "shield" | "flask" | "drop";

export interface Announcement {
  /** index du lieu lié */
  i: number;
  tag: string;
  t: string;
  x: string;
  c1: string;
  c2: string;
  icon: AnnouncementIcon;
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
