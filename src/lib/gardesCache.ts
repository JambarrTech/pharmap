import type { Announcement, IndexedPlace } from "@/lib/types";

export type Structure = IndexedPlace;

export type Cache = {
  savedAt: number;
  structures: Structure[];
  gardes: { date: string; structureId: number }[];
  announcements?: Announcement[];
};

const KEY = "pharmap:v1:donnees";

export const isoLocal = (d = new Date()) => d.toLocaleDateString("fr-CA");

export function saveCache(d: Omit<Cache, "savedAt">) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...d, savedAt: Date.now() }));
  } catch {
    /* stockage indisponible */
  }
}

export function loadCache(): Cache | null {
  try {
    const v = localStorage.getItem(KEY);
    if (!v) return null;
    const parsed = JSON.parse(v) as Cache;
    if (typeof parsed?.savedAt !== "number" || !Array.isArray(parsed.structures) || !Array.isArray(parsed.gardes)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export const ageJours = (t: number) => Math.floor((Date.now() - t) / 864e5);
