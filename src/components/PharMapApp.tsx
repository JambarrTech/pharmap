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
import { INITIAL_GARDES, INITIAL_MESSAGES, P } from "@/lib/data";
import type { ChatMessage, Filter, ScreenId } from "@/lib/types";
import { addDays, dayLabel, reply, tabOf } from "@/lib/utils";

/**
 * L’heure ne peut être connue que côté navigateur : on attend le montage pour
 * afficher l’app (évite tout écart entre le rendu serveur et le client).
 * On rafraîchit chaque minute pour que les statuts Ouvert / Fermé restent justes.
 */
function useNow() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

export default function PharMapApp() {
  const now = useNow();
  if (!now) return <div className="phone" />;
  return <Shell now={now} />;
}

function Shell({ now }: { now: Date }) {
  const H = now.getHours();

  const [screen, setScreen] = useState<ScreenId>("home");
  const [prev, setPrev] = useState<ScreenId>("home");
  /** change à chaque navigation : remonte l’écran (remise à zéro du défilement, du carrousel…) */
  const [navKey, setNavKey] = useState(0);

  const [F, setF] = useState<Filter>("all");
  const [Q, setQ] = useState("");
  const [S, setS] = useState(0);
  const [ficheId, setFicheId] = useState(0);
  const [G, setG] = useState<number[]>(INITIAL_GARDES);

  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const nextId = useRef(1);

  const [toastText, setToastText] = useState("");
  const [toastOn, setToastOn] = useState(false);
  const toastTimer = useRef<number | undefined>(undefined);

  // Valeurs les plus récentes pour la réponse différée d’Awa.
  const gRef = useRef(G);
  const hRef = useRef(H);
  useEffect(() => {
    gRef.current = G;
    hRef.current = H;
  }, [G, H]);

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
    (day: number, pharmacy: number) => {
      setG((g) => g.map((v, i) => (i === day ? pharmacy : v)));
      toast("Garde enregistrée : " + P[pharmacy].n);
    },
    [toast],
  );

  const send = useCallback((raw: string) => {
    const q = raw.trim();
    if (!q) return;
    nextId.current += 1;
    const userId = nextId.current;
    nextId.current += 1;
    const typingId = nextId.current;
    setMessages((m) => [...m, { id: userId, kind: "user", text: q }, { id: typingId, kind: "typing" }]);
    window.setTimeout(() => {
      const r = reply(q, gRef.current, hRef.current);
      setMessages((m) =>
        m.map((x) => (x.id === typingId ? { id: typingId, kind: "bot", text: r.h, actions: r.b } : x)),
      );
    }, 600);
  }, []);

  // Remise du défilement en haut à chaque navigation (comme go() dans la maquette).
  const sections = useRef<Partial<Record<ScreenId, HTMLElement | null>>>({});
  useEffect(() => {
    const el = sections.current[screen];
    if (el) el.scrollTop = 0;
  }, [navKey, screen]);

  const ctx = useMemo<AppContextValue>(
    () => ({
      G,
      H,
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
    [G, H, now, F, Q, S, prev, ficheId, go, openF, saveGarde, messages, send],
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
