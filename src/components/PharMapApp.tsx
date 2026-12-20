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
import { addDays, dayLabel, tabOf } from "@/lib/utils";

function useNow() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

type Bootstrap = { places: IndexedPlace[]; announcements: Announcement[]; gardes: (number | null)[]; serverHour: number };

export default function PharMapApp() {
  const now = useNow();
  const [boot, setBoot] = useState<Bootstrap | null>(null);

  useEffect(() => {
    fetch("/api/bootstrap")
      .then((r) => r.json())
      .then((d: Bootstrap) => setBoot(d))
      .catch(() => setBoot({ places: [], announcements: [], gardes: [null, null, null, null, null, null, null], serverHour: new Date().getHours() }));
  }, []);

  if (!now || !boot) return <div className="phone" />;
  return <Shell now={now} boot={boot} />;
}

function Shell({ now, boot }: { now: Date; boot: Bootstrap }) {
  const H = now.getHours();
  const [places] = useState<IndexedPlace[]>(boot.places);
  const [announcements] = useState<Announcement[]>(boot.announcements);
  const fallbackPh = places.find((p) => p.k === "ph")?.i ?? 0;
  const [G, setG] = useState<number[]>(boot.gardes.map((id) => id ?? fallbackPh));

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
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dayIndex: day, placeId: pharmacy, adminPassword: localStorage.getItem("pharmap_admin_pw") || "" }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast(err.error === "unauthorized" ? "Mot de passe admin incorrect" : "Erreur lors de l'enregistrement");
        return;
      }
      setG((g) => g.map((v, i) => (i === day ? pharmacy : v)));
      const name = places.find((p) => p.i === pharmacy)?.n ?? "Pharmacie";
      toast("Garde enregistrée : " + name);
    },
    [toast, places],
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
      const res = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: q }) });
      const data = await res.json();
      const r = data.reply as { h: string; b?: ChatAction[] };
      setMessages((m) => m.map((x) => (x.id === typingId ? ({ id: typingId, kind: "bot" as const, text: r?.h || "Désolé, une erreur est survenue.", actions: r?.b } as ChatMessage) : x)));
    } catch {
      setMessages((m) => m.map((x) => (x.id === typingId ? ({ id: typingId, kind: "bot" as const, text: "Désolé, une erreur est survenue." } as ChatMessage) : x)));
    }
  }, []);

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
      loading: false,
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
    [places, announcements, G, H, now, F, Q, S, prev, ficheId, go, openF, saveGarde, messages, send],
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
