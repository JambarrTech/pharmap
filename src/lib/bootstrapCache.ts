import type { Announcement, IndexedPlace } from "@/lib/types";

export type Bootstrap = {
  places: IndexedPlace[];
  announcements: Announcement[];
  gardes: (number | null)[];
  serverHour?: number;
};

const KEY = "pharmap:bootstrap";
const TTL = 24 * 60 * 60 * 1000;

export function readBootstrapCache(): { data: Bootstrap; at: number } | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { data: Bootstrap; at: number };
    if (!parsed?.data?.places?.length || !parsed?.data?.gardes?.length) return null;
    if (Date.now() - parsed.at > TTL) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeBootstrapCache(data: Bootstrap): number {
  const at = Date.now();
  try {
    localStorage.setItem(KEY, JSON.stringify({ data, at }));
  } catch {
    /* stockage indisponible */
  }
  return at;
}
