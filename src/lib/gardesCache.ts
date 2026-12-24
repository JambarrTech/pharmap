import type { Announcement, IndexedPlace } from "@/lib/types";
import { dakarDateKey, addDaysIso } from "./time";

export type Structure = IndexedPlace;

export type Cache = {
  savedAt: number;
  structures: Structure[];
  gardes: { date: string; structureId: number | null }[];
  announcements?: Announcement[];
};

const KEY = "pharmap:v2:donnees";
export const CACHE_MAX_AGE_DAYS = 3;

export const isoLocal = (d: Date = new Date()) => dakarDateKey(d);

export function saveCache(d: Omit<Cache, "savedAt">) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...d, savedAt: Date.now() }));
  } catch {
    /* stockage indisponible */
  }
}

function validPlace(p: unknown): p is Structure {
  if (typeof p !== "object" || p === null) return false;
  const x = p as Record<string, unknown>;
  return (
    typeof x.i === "number" &&
    typeof x.n === "string" &&
    (x.k === "ph" || x.k === "cs" || x.k === "ho") &&
    typeof x.d === "string"
  );
}

export function loadCache(): Cache | null {
  try {
    const v = localStorage.getItem(KEY);
    if (!v) return null;
    const parsed = JSON.parse(v) as Cache;
    if (typeof parsed?.savedAt !== "number" || !Array.isArray(parsed.structures) || !Array.isArray(parsed.gardes)) return null;
    if (!parsed.structures.every(validPlace)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export const ageJours = (t: number) => Math.floor((Date.now() - t) / 864e5);

export function isStaleCache(c: Cache | null): boolean {
  if (!c) return true;
  if (ageJours(c.savedAt) >= CACHE_MAX_AGE_DAYS) return true;
  const today = isoLocal();
  return !c.gardes.some((g) => g.date === today && g.structureId != null);
}

export function gardeDatesAhead(start = isoLocal(), days = 7): string[] {
  return Array.from({ length: days }, (_, i) => addDaysIso(start, i));
}
