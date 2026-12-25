"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Announcement, IndexedPlace, Kind } from "@/lib/types";

export type GardeRow = { date: string; placeId: number | null; placeName: string | null };

export type PlaceForm = {
  name: string;
  kind: Kind;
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
  active: boolean;
};

export type AnnouncementForm = {
  placeId: number;
  tag: string;
  title: string;
  detail: string;
  color1: string;
  color2: string;
  icon: Announcement["icon"];
  active: boolean;
};

export const emptyPlace: PlaceForm = {
  name: "",
  kind: "ph",
  district: "",
  phone: "",
  mapX: 50,
  mapY: 50,
  distanceM: 500,
  services: "",
  openHour: 8,
  closeHour: 20,
  alwaysOpen: false,
  lat: null,
  lng: null,
  active: true,
};

export const emptyAnnouncement: AnnouncementForm = {
  placeId: 0,
  tag: "",
  title: "",
  detail: "",
  color1: "#18B07A",
  color2: "#0B7A53",
  icon: "shield",
  active: true,
};

type Toast = { text: string; tone: "ok" | "no" } | null;

type AdminDataValue = {
  places: IndexedPlace[];
  announcements: Announcement[];
  gardes: GardeRow[];
  loading: boolean;
  error: string | null;
  busy: boolean;
  toast: Toast;
  refresh: () => Promise<void>;
  notify: (text: string) => void;
  fail: (text: string) => void;
  dismissToast: () => void;
  saveGarde: (dayIndex: number, placeId: number) => Promise<boolean>;
  savePlace: (form: PlaceForm, editingId: number | null) => Promise<boolean>;
  togglePlace: (p: IndexedPlace) => Promise<boolean>;
  archivePlace: (p: IndexedPlace) => Promise<boolean>;
  saveAnnouncement: (form: AnnouncementForm, editingId: number | null) => Promise<boolean>;
  toggleAnnouncement: (a: Announcement) => Promise<boolean>;
  archiveAnnouncement: (a: Announcement) => Promise<boolean>;
};

const AdminDataContext = createContext<AdminDataValue | null>(null);

async function api(path: string, init?: RequestInit): Promise<Record<string, unknown>> {
  const res = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...((init?.headers as Record<string, string>) ?? {}) },
    credentials: "include",
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({})) as Record<string, unknown>;
  if (!res.ok) {
    const code = typeof data.error === "string" ? data.error : "";
    throw new Error(
      code === "unauthorized"
        ? "Connexion admin requise"
        : code === "forbidden"
          ? "Action non autorisée"
          : code || "Une erreur est survenue",
    );
  }
  return data;
}

export function AdminDataProvider({ children }: { children: ReactNode }) {
  const [places, setPlaces] = useState<IndexedPlace[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [gardes, setGardes] = useState<GardeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<Toast>(null);
  const timer = useRef<number | null>(null);

  const dismissToast = useCallback(() => {
    if (timer.current != null) window.clearTimeout(timer.current);
    timer.current = null;
    setToast(null);
  }, []);

  const showToast = useCallback((text: string, tone: "ok" | "no") => {
    if (timer.current != null) window.clearTimeout(timer.current);
    setToast({ text, tone });
    timer.current = window.setTimeout(() => setToast(null), tone === "ok" ? 2800 : 4000);
  }, []);

  const notify = useCallback((text: string) => showToast(text, "ok"), [showToast]);
  const fail = useCallback((text: string) => showToast(text, "no"), [showToast]);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [p, a, g] = await Promise.all([
        api("/api/places?all=1"),
        api("/api/announcements?all=1"),
        api("/api/gardes"),
      ]);
      setPlaces((p.places as IndexedPlace[]) ?? []);
      setAnnouncements((a.announcements as Announcement[]) ?? []);
      setGardes((g.gardes as GardeRow[]) ?? []);
    } catch {
      setError("Impossible de charger les données de l’administration.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    return () => {
      if (timer.current != null) window.clearTimeout(timer.current);
    };
  }, [refresh]);

  const run = useCallback(async (fn: () => Promise<string>): Promise<boolean> => {
    setBusy(true);
    try {
      const message = await fn();
      await refresh();
      notify(message);
      return true;
    } catch (e) {
      fail(e instanceof Error ? e.message : "Erreur");
      return false;
    } finally {
      setBusy(false);
    }
  }, [refresh, notify, fail]);

  const saveGarde = useCallback((dayIndex: number, placeId: number) =>
    run(async () => {
      await api("/api/gardes", { method: "PUT", body: JSON.stringify({ dayIndex, placeId }) });
      return "Garde enregistrée";
    }), [run]);

  const savePlace = useCallback((form: PlaceForm, editingId: number | null) =>
    run(async () => {
      await api(editingId ? `/api/places/${editingId}` : "/api/places", {
        method: editingId ? "PATCH" : "POST",
        body: JSON.stringify(form),
      });
      return editingId ? "Lieu mis à jour" : "Lieu ajouté";
    }), [run]);

  const togglePlace = useCallback((p: IndexedPlace) =>
    run(async () => {
      await api(`/api/places/${p.i}`, { method: "PATCH", body: JSON.stringify({ active: p.active === false }) });
      return p.active === false ? "Lieu réactivé" : "Lieu désactivé";
    }), [run]);

  const archivePlace = useCallback((p: IndexedPlace) =>
    run(async () => {
      await api(`/api/places/${p.i}`, { method: "DELETE" });
      return "Lieu archivé";
    }), [run]);

  const saveAnnouncement = useCallback((form: AnnouncementForm, editingId: number | null) =>
    run(async () => {
      await api(editingId ? `/api/announcements/${editingId}` : "/api/announcements", {
        method: editingId ? "PATCH" : "POST",
        body: JSON.stringify(form),
      });
      return editingId ? "Annonce mise à jour" : "Annonce publiée";
    }), [run]);

  const toggleAnnouncement = useCallback((a: Announcement) =>
    run(async () => {
      await api(`/api/announcements/${a.id}`, { method: "PATCH", body: JSON.stringify({ active: a.active === false }) });
      return a.active === false ? "Annonce réactivée" : "Annonce désactivée";
    }), [run]);

  const archiveAnnouncement = useCallback((a: Announcement) =>
    run(async () => {
      await api(`/api/announcements/${a.id}`, { method: "DELETE" });
      return "Annonce expirée";
    }), [run]);

  return (
    <AdminDataContext.Provider value={{
      places, announcements, gardes, loading, error, busy, toast,
      refresh, notify, fail, dismissToast,
      saveGarde, savePlace, togglePlace, archivePlace,
      saveAnnouncement, toggleAnnouncement, archiveAnnouncement,
    }}>
      {children}
    </AdminDataContext.Provider>
  );
}

export function useAdminData(): AdminDataValue {
  const ctx = useContext(AdminDataContext);
  if (!ctx) throw new Error("useAdminData doit être utilisé dans <AdminDataProvider>");
  return ctx;
}
