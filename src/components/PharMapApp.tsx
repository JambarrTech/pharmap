"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppContext, type AppContextValue } from "./AppContext";
import Admin from "./screens/Admin";
import Agent from "./screens/Agent";
import Fiche from "./screens/Fiche";
import Gardes from "./screens/Gardes";
import Home from "./screens/Home";
import MapScreen from "./screens/MapScreen";
import Urgences from "./screens/Urgences";
import NavBar from "./NavBar";
import Onboarding, { ONBOARDING_KEY } from "./Onboarding";
import { FicheSkeleton, GardesSkeleton, HomeSkeleton, MapSkeleton, UrgencesSkeleton } from "./ScreenSkeletons";
import { INITIAL_MESSAGES } from "@/lib/data";
import { isoLocal, loadCache, saveCache, type Cache } from "@/lib/gardesCache";
import type { Announcement, ChatAction, ChatMessage, Filter, IndexedPlace, ScreenId } from "@/lib/types";
import { addDays, dayLabel, tabOf, type LatLng } from "@/lib/utils";

function useNow() {
  const [now, setNow] = useState<Date>(new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

const FALLBACK_PLACES: IndexedPlace[] = [
  { i: 1, n: "Pharmacie du Centre", k: "ph", q: "Centre-ville", t: "77 000 00 00", x: 49, y: 42, d: "350 m", s: "Médicaments, conseils, tests rapides", o: 8, c: 22, a: false, lat: 14.9498, lng: -16.8175 },
  { i: 2, n: "Pharmacie de la Gare", k: "ph", q: "Quartier de la Gare", t: "77 000 00 01", x: 22, y: 34, d: "1,2 km", s: "Médicaments, matériel médical", o: 8, c: 22, a: false, lat: 14.9525, lng: -16.824 },
  { i: 3, n: "Pharmacie du Marché", k: "ph", q: "Marché central", t: "77 000 00 02", x: 74, y: 32, d: "900 m", s: "Médicaments, produits de soin", o: 8, c: 22, a: false, lat: 14.9482, lng: -16.8125 },
  { i: 4, n: "Pharmacie des Baobabs", k: "ph", q: "Quartier Nord", t: "77 000 00 03", x: 62, y: 64, d: "2,1 km", s: "Médicaments, conseils", o: 8, c: 22, a: false, lat: 14.9565, lng: -16.815 },
  { i: 5, n: "Centre de santé [Nom]", k: "cs", q: "Quartier [Nom]", t: "77 000 00 04", x: 20, y: 62, d: "1,6 km", s: "Consultations, vaccination, soins de base", o: 8, c: 17, a: false, lat: 14.954, lng: -16.828 },
  { i: 6, n: "Hôpital de Tivaouane", k: "ho", q: "Route de Thiès", t: "77 000 00 05", x: 82, y: 68, d: "2,8 km", s: "Urgences, hospitalisation, maternité", o: null, c: null, a: true, lat: 14.9445, lng: -16.8095 },
];
const FALLBACK_ANNOUNCEMENTS: Announcement[] = [
  { id: 1, i: 5, tag: "Vaccination", t: "Vaccination gratuite des enfants", x: "Chaque mercredi, de 8h à 12h.", c1: "#18B07A", c2: "#0B7A53", icon: "shield" },
  { id: 2, i: 1, tag: "Dépistage", t: "Test de glycémie gratuit", x: "Ce samedi, de 9h à 13h, sans rendez-vous.", c1: "#27AFC4", c2: "#10667F", icon: "flask" },
  { id: 3, i: 6, tag: "Don du sang", t: "Collecte de sang à l'hôpital", x: "Jeudi prochain, de 9h à 15h.", c1: "#EE6049", c2: "#B82E1B", icon: "drop" },
];
const EMPTY: Bootstrap = { places: FALLBACK_PLACES, announcements: FALLBACK_ANNOUNCEMENTS, gardes: [1, 2, 3, 4, 1, 2, 3] };

export type Bootstrap = { places: IndexedPlace[]; announcements: Announcement[]; gardes: (number | null)[]; serverHour?: number };

function bootFromCache(c: Cache): Bootstrap {
  const today = new Date();
  return {
    places: c.structures,
    announcements: c.announcements ?? [],
    gardes: Array.from({ length: 7 }, (_, i) => {
      const d = isoLocal(addDays(today, i));
      return c.gardes.find((g) => g.date === d)?.structureId ?? null;
    }),
  };
}

function cacheFromBoot(d: Bootstrap): Omit<Cache, "savedAt"> {
  const today = new Date();
  const fallback = d.places.find((p) => p.k === "ph")?.i ?? 0;
  return {
    structures: d.places,
    announcements: d.announcements,
    gardes: Array.from({ length: 7 }, (_, i) => ({
      date: isoLocal(addDays(today, i)),
      structureId: d.gardes[i] ?? fallback,
    })),
  };
}

function saveCacheAndReturnTime(d: Bootstrap): number {
  saveCache(cacheFromBoot(d));
  return Date.now();
}

export default function PharMapApp({ initialBoot = null }: { initialBoot?: Bootstrap | null }) {
  const [onboarding, setOnboarding] = useState<boolean | null>(null);
  useEffect(() => {
    try {
      setOnboarding(localStorage.getItem(ONBOARDING_KEY) !== "1");
    } catch {
      setOnboarding(false);
    }
  }, []);
  const now = useNow();
  const [cache] = useState(() => (initialBoot ? null : loadCache()));
  const [boot, setBoot] = useState<Bootstrap>(initialBoot ?? (cache ? bootFromCache(cache) : EMPTY));
  const [cachedAt, setCachedAt] = useState<number | null>(cache?.savedAt ?? null);
  const [loading, setLoading] = useState(() => !initialBoot && !cache);
  const [offline, setOffline] = useState(false);
  const [pos, setPos] = useState<LatLng | null>(null);

  useEffect(() => {
    if (typeof navigator === "undefined") return;
    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  const load = useCallback(async () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) return;
    try {
      const r = await fetch("/api/bootstrap", { cache: "no-store" });
      if (!r.ok) throw new Error("bootstrap " + r.status);
      const data = (await r.json()) as Bootstrap;
      setBoot(data);
      setCachedAt(saveCacheAndReturnTime(data));
    } catch {
      // conserve les données déjà affichées ou le cache
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialBoot) setCachedAt(saveCacheAndReturnTime(initialBoot));
  }, [initialBoot]);

  useEffect(() => {
    if (!initialBoot) void load();
    const id = window.setInterval(load, 60_000);
    const onFocus = () => load();
    const onOnline = () => load();
    window.addEventListener("focus", onFocus);
    window.addEventListener("online", onOnline);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onOnline);
    };
  }, [load, initialBoot]);

  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return;
    const id = navigator.geolocation.watchPosition(
      (p) => setPos({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => undefined,
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, []);

  if (onboarding) return <Onboarding onDone={() => setOnboarding(false)} />;

  return <Shell now={now} boot={boot} pos={pos} refresh={load} loading={loading} offline={offline} cachedAt={cachedAt} />;
}

function Shell({
  now,
  boot,
  pos,
  refresh,
  loading,
  offline,
  cachedAt,
}: {
  now: Date;
  boot: Bootstrap;
  pos: LatLng | null;
  refresh: () => Promise<void>;
  loading: boolean;
  offline: boolean;
  cachedAt: number | null;
}) {
  const H = now.getHours();
  const places = boot.places;
  const announcements = boot.announcements;
  const fallbackPh = places.find((p) => p.k === "ph")?.i ?? 0;
  const G = boot.gardes.map((id) => id ?? fallbackPh);

  const [screen, setScreen] = useState<ScreenId>("home");
  const [prev, setPrev] = useState<ScreenId>("home");
  const [navKey, setNavKey] = useState(0);

  const [F, setF] = useState<Filter>("all");
  const [Q, setQ] = useState("");
  const [S, setS] = useState<number>(places[0]?.i ?? 0);
  const [ficheId, setFicheId] = useState<number>(places[0]?.i ?? 0);

  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES as ChatMessage[]);
  const nextId = useRef(1);

  const [toastText, setToastText] = useState("");
  const [toastOn, setToastOn] = useState(false);
  const toastTimer = useRef<number | undefined>(undefined);

  const go = useCallback((s: ScreenId, from?: ScreenId) => {
    if (from) setPrev(from);
    setScreen(s);
    setNavKey((k) => k + 1);
  }, []);

  const openF = useCallback(
    (i: number, from: ScreenId) => {
      setS(i);
      setFicheId(i);
      go("fiche", from);
    },
    [go],
  );

  const toast = useCallback((m: string) => {
    setToastText(m);
    setToastOn(true);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastOn(false), 2600);
  }, []);

  const saveGarde = useCallback(
    async (day: number, pharmacy: number) => {
      const res = await fetch("/api/gardes", {
        method: "PUT",
        headers: { "Content-Type": "application/json", "x-admin-password": localStorage.getItem("pharmap_admin_pw") || "" },
        body: JSON.stringify({ dayIndex: day, placeId: pharmacy }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast(err.error === "unauthorized" ? "Mot de passe admin incorrect" : "Erreur lors de l'enregistrement");
        return;
      }
      await refresh();
      const name = places.find((p) => p.i === pharmacy)?.n ?? "Pharmacie";
      toast("Garde enregistrée : " + name);
    },
    [toast, places, refresh],
  );

  const send = useCallback(async (raw: string) => {
    const q = raw.trim();
    if (!q) return;
    nextId.current += 1;
    const userId = nextId.current;
    nextId.current += 1;
    const typingId = nextId.current;
    setMessages((m) => [...m, { id: userId, kind: "user", text: q }, { id: typingId, kind: "typing" }]);
    try {
      const res = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: q, pos }) });
      const data = await res.json();
      const r = data.reply as { h: string; b?: ChatAction[] };
      setMessages((m) => m.map((x) => (x.id === typingId ? ({ id: typingId, kind: "bot" as const, text: r?.h || "Désolé, une erreur est survenue.", actions: r?.b } as ChatMessage) : x)));
    } catch {
      setMessages((m) => m.map((x) => (x.id === typingId ? ({ id: typingId, kind: "bot" as const, text: "Désolé, une erreur est survenue." } as ChatMessage) : x)));
    }
  }, [pos]);

  // Si la fiche ouverte n'existe plus (lieu désactivé), on retombe sur le premier lieu.
  useEffect(() => {
    if (places.length && !places.some((p) => p.i === S)) setS(places[0].i);
    if (places.length && !places.some((p) => p.i === ficheId)) setFicheId(places[0].i);
  }, [places, S, ficheId]);

  const sections = useRef<Partial<Record<ScreenId, HTMLElement | null>>>({});
  useEffect(() => {
    const el = sections.current[screen];
    if (el) el.scrollTop = 0;
  }, [navKey, screen]);

  const ctx = useMemo<AppContextValue>(
    () => ({
      places,
      announcements,
      G,
      H,
      pos,
      loading,
      offline,
      cachedAt,
      refresh,
      notify: toast,
      D: (i) => addDays(now, i),
      dt: (i) => dayLabel(now, i),
      F,
      setF,
      Q,
      setQ,
      S,
      setS,
      prev,
      ficheId,
      go,
      openF,
      saveGarde,
      messages,
      send,
    }),
    [places, announcements, G, H, pos, refresh, loading, offline, cachedAt, toast, now, F, Q, S, prev, ficheId, go, openF, saveGarde, messages, send],
  );

  const tab = tabOf(screen === "fiche" ? prev : screen);
  const section = (id: ScreenId) => ({
    id,
    ref: (el: HTMLElement | null) => {
      sections.current[id] = el;
    },
    className: "scr" + (screen === id ? " on" : ""),
  });

  return (
    <AppContext.Provider value={ctx}>
      <div className="phone app-shell">
        <section {...section("home")}>{screen === "home" && <div className="fin"><Suspense fallback={<HomeSkeleton onSearch={() => undefined} />}><Home key={navKey} /></Suspense></div>}</section>
        <section {...section("carte")}>{screen === "carte" && <div className="fin"><Suspense fallback={<MapSkeleton />}><MapScreen key={navKey} /></Suspense></div>}</section>
        <section {...section("agent")}>
          <Agent visit={screen === "agent" ? navKey : -1} />
        </section>
        <section {...section("gardes")}>{screen === "gardes" && <div className="fin"><Suspense fallback={<GardesSkeleton />}><Gardes key={navKey} /></Suspense></div>}</section>
        <section {...section("urgences")}>{screen === "urgences" && <div className="fin"><Suspense fallback={<UrgencesSkeleton onBack={() => go("home")} />}><Urgences key={navKey} /></Suspense></div>}</section>
        <section {...section("fiche")}>{screen === "fiche" && <div className="fin"><Suspense fallback={<FicheSkeleton onBack={() => go(prev)} />}><Fiche key={navKey} /></Suspense></div>}</section>
        <section {...section("admin")}>{screen === "admin" && <Admin key={navKey} />}</section>
        <div id="toast" role="status" className={toastOn ? "on" : ""}>
          {toastText}
        </div>
        <div className="navbg" aria-hidden="true" />
        <NavBar tab={tab} onSelect={(s) => go(s)} />
      </div>
    </AppContext.Provider>
  );
}
