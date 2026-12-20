"use client";

import { useState, type CSSProperties, type KeyboardEvent, type UIEvent } from "react";
import { useApp } from "../AppContext";
import ActionButtons from "../ui/ActionButtons";
import Chip from "../ui/Chip";
import { ANNOUNCEMENT_PATHS, HeroCross, Icon, KIND_PATHS, LogoMark, PATH_CALENDAR, PATH_PIN, PATH_SEARCH } from "../ui/icons";

const g = "#0B7A53";

export default function Home() {
  const { places, announcements, G, go, openF, setF, setQ } = useApp();
  const p = places.find((x) => x.i === G[0]) ?? places[0];
  const [dot, setDot] = useState(0);

  const onSearchKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      setQ(e.currentTarget.value.trim().toLowerCase());
      setF("all");
      go("carte");
    }
  };

  const onCarouselScroll = (e: UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const first = el.firstElementChild as HTMLElement | null;
    if (!first) return;
    setDot(Math.round(el.scrollLeft / (first.offsetWidth + 12)));
  };

  if (!p) return <div className="mu s14">Chargement…</div>;

  return (
    <>
      <div className="top">
        <div className="logo">
          <LogoMark />
          <span>
            <b>Phar</b>
            <em>Map</em>
          </span>
        </div>
        <span className="city">Tivaouane</span>
      </div>
      <div className="headline">
        <h1>Trouve une pharmacie près de toi.</h1>
        <p>De garde, ouverte ou la plus proche.</p>
      </div>

      <label className="search">
        <span className="sbtn">
          <Icon color="#fff" size={18} strokeWidth={2} roundJoin={false}>
            {PATH_SEARCH}
          </Icon>
        </span>
        <input id="hs" type="text" aria-label="Rechercher une pharmacie, un quartier" placeholder="Pharmacie, quartier…" onKeyDown={onSearchKey} />
      </label>

      <div className="car" id="car" onScroll={onCarouselScroll}>
        <div className="hero">
          <HeroCross />
          <span className="lab">Pharmacie de garde aujourd'hui</span>
          <h2>{p.n}</h2>
          <p>{p.q + " · Ouverte 24h/24"}</p>
          <ActionButtons p={p} />
        </div>
        {announcements.map((a) => {
          const place = places.find((x) => x.i === a.i);
          return (
            <div key={a.i + a.tag} className="ad" style={{ "--c1": a.c1, "--c2": a.c2 } as CSSProperties}>
              <span className="x2">
                <Icon color="#fff" size={76}>
                  {ANNOUNCEMENT_PATHS[a.icon]}
                </Icon>
              </span>
              <span className="lab">{a.tag}</span>
              <span className="t2">{a.t}</span>
              <span className="p2">{a.x}</span>
              <button className="cta" onClick={() => openF(a.i, "home")} aria-label={"Voir la fiche : " + (place?.n ?? "")}>
                <span>{place?.n ?? "Voir le lieu"}</span>
                <i aria-hidden="true">›</i>
              </button>
            </div>
          );
        })}
      </div>
      <div className="dots" aria-hidden="true">
        {[0, ...announcements].map((_, i) => (
          <span key={i} className={i === dot ? "on" : ""} />
        ))}
      </div>

      <h3>Annonces</h3>
      <div className="urgs">
        {[
          ["SAMU", "1515"],
          ["Pompiers", "18"],
          ["Police", "17"],
        ].map(([name, num]) => (
          <div key={num} className="urg">
            <b>{name}</b>
            <a href={"tel:" + num}>{num}</a>
          </div>
        ))}
      </div>

      <h3>Autour de toi</h3>
      <div className="cats">
        {(
          [
            { icon: KIND_PATHS.ph, label: "Pharmacies", filter: "ph" as const },
            { icon: PATH_CALENDAR, label: "Gardes", screen: "gardes" as const },
            { icon: KIND_PATHS.cs, label: "Santé", filter: "cs" as const },
            { icon: KIND_PATHS.ho, label: "Urgences", screen: "urgences" as const },
          ] as const
        ).map((c) => (
          <button
            key={c.label}
            className="cat"
            onClick={() => {
              if ("screen" in c) go(c.screen);
              else {
                setF(c.filter);
                go("carte");
              }
            }}
          >
            <span className="ico">
              <Icon color={g} size={26}>
                {c.icon}
              </Icon>
            </span>
            <span>{c.label}</span>
          </button>
        ))}
      </div>

      <div className="sec">
        <h3>Autour de toi</h3>
        <button
          className="more"
          onClick={() => {
            setF("all");
            go("carte");
          }}
        >
          Voir tout ›
        </button>
      </div>
      <div className="list">
        {places.slice(0, 4).map((pl) => (
          <div key={pl.i} className="it">
            <span className="ico">
              <Icon color={g}>{KIND_PATHS[pl.k]}</Icon>
            </span>
            <span className="t">
              <b>{pl.n}</b>
              <span className="mu s13">{`${pl.q} · ${pl.d}`}</span>
            </span>
            <Chip place={pl} />
            <button className="chev" onClick={() => openF(pl.i, "home")} aria-label={"Voir la fiche : " + pl.n}>
              ›
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
