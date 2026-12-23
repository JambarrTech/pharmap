import type { AnnouncementIcon, PlaceKind } from "@prisma/client";
import type { Announcement, IndexedPlace, Kind } from "./types";
import { formatDistance } from "./utils";

export function kindToCode(kind: PlaceKind): Kind {
  if (kind === "PHARMACY") return "ph";
  if (kind === "HEALTH_CENTER") return "cs";
  return "ho";
}

export function codeToKind(code: Kind): PlaceKind {
  if (code === "ph") return "PHARMACY";
  if (code === "cs") return "HEALTH_CENTER";
  return "HOSPITAL";
}

export function iconToCode(icon: AnnouncementIcon): Announcement["icon"] {
  if (icon === "SHIELD") return "shield";
  if (icon === "FLASK") return "flask";
  return "drop";
}

export function codeToIcon(code: Announcement["icon"]): AnnouncementIcon {
  if (code === "shield") return "SHIELD";
  if (code === "flask") return "FLASK";
  return "DROP";
}

export function placeToUi(p: {
  id: number;
  name: string;
  kind: PlaceKind;
  district: string;
  phone: string;
  mapX: number;
  mapY: number;
  distanceM: number;
  services: string;
  openHour: number | null;
  closeHour: number | null;
  alwaysOpen: boolean;
  lat: number | null;
  lng: number | null;
  active?: boolean;
}): IndexedPlace {
  return {
    i: p.id,
    n: p.name,
    k: kindToCode(p.kind),
    q: p.district,
    t: p.phone,
    x: p.mapX,
    y: p.mapY,
    d: formatDistance(p.distanceM),
    s: p.services,
    o: p.alwaysOpen ? null : p.openHour,
    c: p.alwaysOpen ? null : p.closeHour,
    a: p.alwaysOpen,
    lat: p.lat,
    lng: p.lng,
    active: p.active,
    distanceM: p.distanceM,
  };
}

export function announcementToUi(a: {
  id: number;
  placeId: number;
  tag: string;
  title: string;
  detail: string;
  color1: string;
  color2: string;
  icon: AnnouncementIcon;
  active?: boolean;
}): Announcement {
  return {
    id: a.id,
    i: a.placeId,
    tag: a.tag,
    t: a.title,
    x: a.detail,
    c1: a.color1,
    c2: a.color2,
    icon: iconToCode(a.icon),
    active: a.active,
  };
}
