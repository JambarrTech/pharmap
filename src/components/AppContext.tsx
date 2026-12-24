"use client";

import { createContext, useContext } from "react";
import type { LatLng } from "@/lib/utils";
import type { Announcement, ChatMessage, Filter, IndexedPlace, ScreenId } from "@/lib/types";

export interface AppContextValue {
  places: IndexedPlace[];
  announcements: Announcement[];
  /** ids des pharmacies de garde pour les 7 prochains jours (G[0] = aujourd'hui) */
  G: number[];
  /** heure courante (0-23) */
  H: number;
  /** position de l'utilisateur (gǸolocalisation), si autorisǸe */
  pos: LatLng | null;
  loading: boolean;
  /** erreur de chargement des donnǸes (sans donnǸes disponibles) */
  error: string | null;
  /** hors connexion (navigator.onLine === false) */
  offline: boolean;
  /** horodatage des derni��res donnǸes mises en cache */
  cachedAt: number | null;
  /** recharge les donnǸes depuis l'API */
  refresh: () => Promise<void>;
  /** message ǸphǸm��re en bas de l'Ǹcran */
  notify: (m: string) => void;

  D: (i: number) => Date;
  dt: (i: number) => string;

  F: Filter;
  setF: (f: Filter) => void;
  Q: string;
  setQ: (q: string) => void;
  S: number;
  setS: (i: number) => void;

  prev: ScreenId;
  ficheId: number;

  go: (s: ScreenId, from?: ScreenId) => void;
  openF: (i: number, from: ScreenId) => void;

  messages: ChatMessage[];
  send: (q: string) => void;
}

export const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp doit être utilisé dans <PharMapApp>");
  return ctx;
}
