"use client";

import { createContext, useContext } from "react";
import type { LatLng } from "@/lib/utils";
import type { Announcement, ChatMessage, Filter, IndexedPlace, ScreenId } from "@/lib/types";

export interface AppContextValue {
  places: IndexedPlace[];
  announcements: Announcement[];
  G: (number | null)[];
  H: number;
  pos: LatLng | null;
  locate: () => Promise<LatLng | null>;
  loading: boolean;
  error: string | null;
  offline: boolean;
  cachedAt: number | null;
  refresh: () => Promise<void>;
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
