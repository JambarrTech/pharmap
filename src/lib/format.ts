import type { AnnouncementIcon as DbAnnouncementIcon, PlaceKind } from "@/server/db/schema";
import type { Announcement, IndexedPlace, Kind } from "./types";
import { formatDistance } from "./utils";

export type PlaceRow = {
  id: number;
  name: string;
  kind: PlaceKind;
  district: string;
  phone: string;
  mapX: number;
  mapY: number;
  distanceM: number;
  services: string;
  address?: string | null;
  lat?: number | null;
  lng?: number | null;
  status?: "draft" | "published" | "archived";
};

export type HoursRow = {
  placeId: number;
  day: number;
  openHour: number | null;
  closeHour: number | null;
  alwaysOpen: boolean;
};

export type AnnouncementRow = {
  id: number;
  placeId: number;
  tag: string;
  title: string;
  detail: string;
  color1: string;
  color2: string;
  icon: DbAnnouncementIcon;
  status?: "draft" | "scheduled" | "active" | "expired";
};

export type HoursMap = Record<number, [number, number] | null>;

export function buildHoursMap(rows: HoursRow[]): HoursMap {
  const map: HoursMap = {};
  for (const r of rows) {
    map[r.day] = r.alwaysOpen || (r.openHour == null && r.closeHour == null) ? null : [r.openHour ?? 8, r.closeHour ?? 22];
  }
  return map;
}

export function placeToUi(p: PlaceRow, hours: HoursMap = {}, day = 0): IndexedPlace {
  const range = Object.prototype.hasOwnProperty.call(hours, day) ? hours[day] : p.kind === "ho" ? null : p.kind === "ph" ? [8, 22] : [8, 17];
  return {
    i: p.id,
    n: p.name,
    k: p.kind as Kind,
    q: p.district,
    t: p.phone,
    x: p.mapX,
    y: p.mapY,
    d: formatDistance(p.distanceM),
    s: p.services,
    o: range ? range[0] : null,
    c: range ? range[1] : null,
    a: range === null,
    lat: p.lat ?? null,
    lng: p.lng ?? null,
    active: p.status == null ? true : p.status === "published",
    distanceM: p.distanceM,
    hours,
  };
}

export function announcementToUi(a: AnnouncementRow): Announcement {
  return {
    id: a.id,
    i: a.placeId,
    tag: a.tag,
    t: a.title,
    x: a.detail,
    c1: a.color1,
    c2: a.color2,
    icon: a.icon as Announcement["icon"],
    active: a.status == null ? true : a.status === "active",
  };
}
