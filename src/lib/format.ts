import type { AnnouncementIcon, PlaceKind } from "@prisma/client";
import type { Announcement, IndexedPlace, Kind, Place } from "./types";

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

export function formatDistance(distanceM: number): string {
  if (distanceM >= 1000) {
    const km = distanceM / 1000;
    return (Number.isInteger(km) ? String(km) : km.toFixed(1).replace(".", ",")) + " km";
  }
  return distanceM + " m";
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
  };
}

export function announcementToUi(a: {
  placeId: number;
  tag: string;
  title: string;
  detail: string;
  color1: string;
  color2: string;
  icon: AnnouncementIcon;
}): Announcement {
  return {
    i: a.placeId,
    tag: a.tag,
    t: a.title,
    x: a.detail,
    c1: a.color1,
    c2: a.color2,
    icon: iconToCode(a.icon),
  };
}
