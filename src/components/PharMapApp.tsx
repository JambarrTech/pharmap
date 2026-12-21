"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppContext, type AppContextValue } from "./AppContext";
import Admin from "./screens/Admin";
import Agent from "./screens/Agent";
import Fiche from "./screens/Fiche";
import Gardes from "./screens/Gardes";
import Home from "./screens/Home";
import MapScreen from "./screens/MapScreen";
import Urgences from "./screens/Urgences";
import NavBar from "./NavBar";
import { INITIAL_MESSAGES } from "@/lib/data";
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

type Bootstrap = { places: IndexedPlace[]; announcements: Announcement[]; gardes: (number | null)[]; serverHour?: number };

const EMPTY: Bootstrap = { places: [], announcements: [], gardes: [null, null, null, null, null, null, null] };

export default function PharMapApp({ initialBoot = null }: { initialBoot?: Bootstrap | null }) {
  const now = useNow();
  const [boot, setBoot] = useState<Bootstrap>(initialBoot ?? EMPTY);
  const [pos, setPos] = useState<LatLng | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/bootstrap", { cache: "no-store" });
      if (!r.ok) throw new Error("bootstrap " + r.status);
      setBoot((await r.json()) as Bootstrap);
    } catch {
      // conserve les données déjà affichées
    }
  }, []);

  useEffect(() => {
    if (!initialBoot) void load();
    const id = window.setInterval(load, 60_000);
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("focus", onFocus);
    };
  }, [load, initialBoot]);

  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (p) => setPos({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => undefined,
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300_000 },
    );
  }, []);

  return <Shell now={now} boot={boot} pos={pos} refresh={load} />;
}

function Shell({ now, boot, pos, refresh }: { now: Date; boot: Bootstrap; pos: LatLng | null; refresh: () => Promise<void> }) {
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
      loading: false,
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
    [places, announcements, G, H, pos, refresh, toast, now, F, Q, S, prev, ficheId, go, openF, saveGarde, messages, send],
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
      <div className="phone">
        <section {...section("home")}>{screen === "home" && <Home key={navKey} />}</section>
        <section {...section("carte")}>{screen === "carte" && <MapScreen key={navKey} />}</section>
        <section {...section("agent")}>
          <Agent visit={screen === "agent" ? navKey : -1} />
        </section>
        <section {...section("gardes")}>{screen === "gardes" && <Gardes key={navKey} />}</section>
        <section {...section("urgences")}>{screen === "urgences" && <Urgences key={navKey} />}</section>
        <section {...section("fiche")}>{screen === "fiche" && <Fiche key={navKey} />}</section>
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
