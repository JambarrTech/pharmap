"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppContext, type AppContextValue } from "./AppContext";
import Agent from "./screens/Agent";
import Fiche from "./screens/Fiche";
import Gardes from "./screens/Gardes";
import Home from "./screens/Home";
import MapScreen from "./screens/MapScreen";
import Urgences from "./screens/Urgences";
import NavBar from "./NavBar";
import { FicheSkeleton, GardesSkeleton, HomeSkeleton, MapSkeleton, UrgencesSkeleton } from "./ScreenSkeletons";
import { INITIAL_MESSAGES } from "@/lib/data";
import { loadCache, saveCache, type Cache } from "@/lib/gardesCache";
import type { Announcement, ChatAction, ChatMessage, Filter, IndexedPlace, ScreenId } from "@/lib/types";
import { addDaysIso, dakarDateKey, dakarHour, dayLabelIso, isoToLocalDate } from "@/lib/time";
import { tabOf, type LatLng } from "@/lib/utils";

function useHour() {
  const [hour, setHour] = useState<number>(() => dakarHour());
  useEffect(() => {
    const id = window.setInterval(() => setHour(dakarHour()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  return hour;
}

export type Bootstrap = {
  places: IndexedPlace[];
  announcements: Announcement[];
  gardes: (number | null)[];
  serverHour?: number;
  serverDate?: string;
};

function bootFromCache(c: Cache): Bootstrap {
  return {
    places: c.structures,
    announcements: c.announcements ?? [],
    gardes: Array.from({ length: 7 }, (_, i) => c.gardes.find((g) => g.date === addDaysIso(dakarDateKey(), i))?.structureId ?? c.gardes[i]?.structureId ?? null),
    serverDate: dakarDateKey(),
    serverHour: dakarHour(),
  };
}

function cacheFromBoot(d: Bootstrap): Omit<Cache, "savedAt"> {
  const base = d.serverDate ?? dakarDateKey();
  return {
    structures: d.places,
    announcements: d.announcements,
    gardes: Array.from({ length: 7 }, (_, i) => ({
      date: addDaysIso(base, i),
      structureId: d.gardes[i] ?? null,
    })),
  };
}

function saveCacheAndReturnTime(d: Bootstrap): number {
  saveCache(cacheFromBoot(d));
  return Date.now();
}

export default function PharMapApp({ initialBoot = null }: { initialBoot?: Bootstrap | null }) {
  const hour = useHour();
  const [boot, setBoot] = useState<Bootstrap | null>(initialBoot);
  const [cachedAt, setCachedAt] = useState<number | null>(null);
  const [loading, setLoading] = useState(() => !initialBoot);
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [pos, setPos] = useState<LatLng | null>(null);
  const bootRef = useRef(boot);
  bootRef.current = boot;
  const reqRef = useRef<AbortController | null>(null);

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

  const load = useCallback(async (silent = false) => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setOffline(true);
      setLoading(false);
      if (!bootRef.current) setError("Connexion indisponible. Vérifie ta connexion puis réessaie.");
      return;
    }
    reqRef.current?.abort();
    const ctrl = new AbortController();
    reqRef.current = ctrl;
    if (!silent) setLoading((v) => v || !bootRef.current);
    try {
      const r = await fetch("/api/bootstrap", { cache: "no-store", signal: ctrl.signal });
      if (!r.ok) throw new Error("bootstrap " + r.status);
      const data = (await r.json()) as Bootstrap;
      if (ctrl.signal.aborted) return;
      setBoot(data);
      setCachedAt(saveCacheAndReturnTime(data));
      setError(null);
    } catch (e) {
      if ((e as { name?: string })?.name === "AbortError") return;
      if (!bootRef.current) setError("Impossible de charger les données pour le moment.");
    } finally {
      if (reqRef.current === ctrl) {
        reqRef.current = null;
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (initialBoot) {
      setCachedAt(saveCacheAndReturnTime(initialBoot));
      setError(null);
      setLoading(false);
      return;
    }
    const c = loadCache();
    if (c) {
      setBoot(bootFromCache(c));
      setCachedAt(c.savedAt);
      setLoading(false);
    }
  }, [initialBoot]);

  useEffect(() => {
    if (!initialBoot) void load();
    const id = window.setInterval(() => void load(true), 60_000);
    const onFocus = () => void load(true);
    const onOnline = () => void load(true);
    window.addEventListener("focus", onFocus);
    window.addEventListener("online", onOnline);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onOnline);
      reqRef.current?.abort();
    };
  }, [load, initialBoot]);

  const locate = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return null;
    return await new Promise<LatLng | null>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (p) => {
          const next = { lat: p.coords.latitude, lng: p.coords.longitude };
          setPos(next);
          resolve(next);
        },
        () => resolve(null),
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
      );
    });
  }, []);

  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return;
    const id = navigator.geolocation.watchPosition(
      (p) => setPos({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => undefined,
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 },
    );
    void locate();
    return () => navigator.geolocation.clearWatch(id);
  }, [locate]);



  return <Shell hour={hour} boot={boot} pos={pos} locate={locate} refresh={() => load()} loading={loading} error={error} offline={offline} cachedAt={cachedAt} />;
}

function Shell({
  hour,
  boot,
  pos,
  locate,
  refresh,
  loading,
  error,
  offline,
  cachedAt,
}: {
  hour: number;
  boot: Bootstrap | null;
  pos: LatLng | null;
  locate: () => Promise<LatLng | null>;
  refresh: () => Promise<void>;
  loading: boolean;
  error: string | null;
  offline: boolean;
  cachedAt: number | null;
}) {
  const H = boot?.serverHour ?? hour;
  const base = boot?.serverDate ?? dakarDateKey();
  const places = boot?.places ?? [];
  const announcements = boot?.announcements ?? [];
  const G = boot?.gardes ?? Array<(number | null)>(7).fill(null);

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
    setScreen((cur) => {
      if (cur !== s) setNavKey((k) => k + 1);
      return s;
    });
  }, []);

  const openF = useCallback(
    (i: number, from: ScreenId) => {
      setS(i);
      setFicheId(i);
      go("fiche", from);
    },
    [go],
  );

  useEffect(() => {
    const onSearch = (e: Event) => {
      const q = String((e as CustomEvent<string>).detail ?? "").trim().toLowerCase();
      setQ(q);
      setF("all");
      go("carte");
    };
    window.addEventListener("pharmap:search", onSearch);
    return () => window.removeEventListener("pharmap:search", onSearch);
  }, [go]);

  const toast = useCallback((m: string) => {
    setToastText(m);
    setToastOn(true);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastOn(false), 2600);
  }, []);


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
      locate,
      loading,
      error,
      offline,
      cachedAt,
      refresh,
      notify: toast,
      D: (i) => isoToLocalDate(addDaysIso(base, i)),
      dt: (i) => dayLabelIso(addDaysIso(base, i)),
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
      messages,
      send,
    }),
    [places, announcements, G, H, base, pos, locate, refresh, loading, error, offline, cachedAt, toast, F, Q, S, prev, ficheId, go, openF, messages, send],
  );

  const tab = tabOf(screen === "fiche" ? prev : screen);
  const [visited, setVisited] = useState<Record<ScreenId, boolean>>({ home: true, carte: false, gardes: false, urgences: false, agent: false, fiche: false });
  useEffect(() => { setVisited((v) => (v[screen] ? v : { ...v, [screen]: true })); }, [screen]);
  const [agentVisit, setAgentVisit] = useState(-1);
  useEffect(() => { if (screen === "agent") setAgentVisit((n) => n + 1); }, [screen, navKey]);

  const section = (id: ScreenId) => ({
    id,
    ref: (el: HTMLElement | null) => {
      sections.current[id] = el;
    },
    className: "scr" + (screen === id ? " on" : ""),
    "aria-hidden": screen !== id || undefined,
  });

  return (
    <AppContext.Provider value={ctx}>
      <div className="phone app-shell">
        <section {...section("home")}>
          <Suspense fallback={<HomeSkeleton onSearch={() => undefined} />}><Home /></Suspense>
        </section>
        <section {...section("carte")}>
          {visited.carte && <Suspense fallback={<MapSkeleton />}><MapScreen /></Suspense>}
        </section>
        <section {...section("agent")}>
          <Agent visit={agentVisit} />
        </section>
        <section {...section("gardes")}>
          {visited.gardes && <Suspense fallback={<GardesSkeleton />}><Gardes /></Suspense>}
        </section>
        <section {...section("urgences")}>
          {visited.urgences && <Suspense fallback={<UrgencesSkeleton onBack={() => go("home")} />}><Urgences /></Suspense>}
        </section>
        <section {...section("fiche")}>
          {visited.fiche && <Suspense fallback={<FicheSkeleton onBack={() => go(prev)} />}><Fiche /></Suspense>}
        </section>
        <div id="toast" role="status" className={toastOn ? "on" : ""}>
          {toastText}
        </div>
        <div className="navbg" aria-hidden="true" />
        <NavBar tab={tab} onSelect={(s) => go(s)} />
      </div>
    </AppContext.Provider>
  );
}
