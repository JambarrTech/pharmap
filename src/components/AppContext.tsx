"use client";

import { createContext, useContext } from "react";
import type { ChatMessage, Filter, ScreenId } from "@/lib/types";

export interface AppContextValue {
  /** pharmacie de garde pour chacun des 7 prochains jours (G[0] = aujourd’hui) */
  G: number[];
  /** heure courante (0–23), sert aux statuts Ouvert / Fermé */
  H: number;
  /** date du i-ème jour à partir d’aujourd’hui */
  D: (i: number) => Date;
  /** « samedi 19 décembre » pour le i-ème jour */
  dt: (i: number) => string;

  /** filtre de la carte */
  F: Filter;
  setF: (f: Filter) => void;
  /** recherche (déjà en minuscules et sans espaces autour) */
  Q: string;
  setQ: (q: string) => void;
  /** lieu sélectionné sur la carte */
  S: number;
  setS: (i: number) => void;

  /** écran précédent la fiche (pour le bouton Retour) */
  prev: ScreenId;
  /** lieu affiché dans la fiche */
  ficheId: number;

  go: (s: ScreenId, from?: ScreenId) => void;
  openF: (i: number, from: ScreenId) => void;
  saveGarde: (day: number, pharmacy: number) => void;

  messages: ChatMessage[];
  send: (q: string) => void;
}

export const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp doit être utilisé dans <PharMapApp>");
  return ctx;
}
