"use client";

import { useState, type CSSProperties, type KeyboardEvent, type UIEvent } from "react";
import { useApp } from "../AppContext";
import ActionButtons from "../ui/ActionButtons";
import Chip from "../ui/Chip";
import {
  ANNOUNCEMENT_PATHS,
  HeroCross,
  Icon,
  KIND_PATHS,
  LogoMark,
  PATH_CALENDAR,
  PATH_PIN,
  PATH_SEARCH,
} from "../ui/icons";
import { A, P } from "@/lib/data";

const g = "#0B7A53";

export default function Home() {
  const { G, go, openF, setF, setQ } = useApp();
  const p = P[G[0]];
  const [dot, setDot] = useState(0);

  const onSearchKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      setQ(e.currentTarget.value.trim().toLowerCase());
      setF("all");
      go("carte");
    }
  };

  /** Met à jour les points du carrousel selon la carte visible. */
  const onCarouselScroll = (e: UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const first = el.firstElementChild as HTMLElement | null;
    if (!first) return;
    setDot(Math.round(el.scrollLeft / (first.offsetWidth + 12)));
  };

  const openCarte = (f: "ph" | "cs" | "ho") => {
    setF(f);
    setQ("");
    go("carte");
  };

  return (
    <>
      <div className="top">
        <div className="logo">
          <span className="mark">
            <LogoMark />
          </span>
          <span className="wm">
            <span>
              <b>Phar</b>
              <em>Map</em>
            </span>
            <small>Santé près de toi</small>
          </span>
        </div>
        <div className="loc">
          <Icon color={g} size={16}>
            {PATH_PIN}
          </Icon>
          Tivaouane
        </div>
      </div>

      <label className="search">
        <span className="sbtn">
          <Icon color="#fff" size={18}>
            {PATH_SEARCH}
          </Icon>
        </span>
        <input
          type="text"
          placeholder="Pharmacie, centre de santé, quartier"
          aria-label="Rechercher"
          onKeyDown={onSearchKey}
        />
      </label>

      <div className="ann" onScroll={onCarouselScroll}>
        <div className="hero">
          <HeroCross />
          <span className="lab">De garde aujourd’hui</span>
          <h2>{p.n}</h2>
          <p>{`${p.q} · Ouverte 24h/24`}</p>
          <ActionButtons p={p} />
        </div>
        {A.map((a) => (
          <div key={a.i + a.tag} className="ad" style={{ "--c1": a.c1, "--c2": a.c2 } as CSSProperties}>
            <span className="x2">
              <Icon color="#fff" size={76}>
                {ANNOUNCEMENT_PATHS[a.icon]}
              </Icon>
            </span>
            <span className="lab">{a.tag}</span>
            <span className="t2">{a.t}</span>
            <span className="p2">{a.x}</span>
            <button
              className="cta"
              onClick={() => openF(a.i, "home")}
              aria-label={"Voir la fiche : " + P[a.i].n}
            >
              <span>{P[a.i].n}</span>
              <i aria-hidden="true">›</i>
            </button>
          </div>
        ))}
      </div>
      <div className="dots" aria-hidden="true">
        {[0, ...A].map((_, i) => (
          <span key={i} className={i === dot ? "on" : ""} />
        ))}
      </div>

      <div className="cats">
        <button className="cat" onClick={() => openCarte("ph")}>
          <i>
            <Icon color={g} size={26}>
              {KIND_PATHS.ph}
            </Icon>
          </i>
          Pharmacies
        </button>
        <button className="cat" onClick={() => openCarte("cs")}>
          <i>
            <Icon color={g} size={26}>
              {KIND_PATHS.cs}
            </Icon>
          </i>
          Santé
        </button>
        <button className="cat" onClick={() => openCarte("ho")}>
          <i>
            <Icon color={g} size={26}>
              {KIND_PATHS.ho}
            </Icon>
          </i>
          Hôpital
        </button>
        <button className="cat" onClick={() => go("gardes")}>
          <i>
            <Icon color={g} size={26}>
              {PATH_CALENDAR}
            </Icon>
          </i>
          Gardes
        </button>
      </div>

      <h3 className="h3r">
        Urgences
        <button className="more" onClick={() => go("urgences")}>
          Voir tout ›
        </button>
      </h3>
      <div className="urgs">
        <div className="urg">
          <span>SAMU</span>
          <a href="tel:1515" aria-label="Appeler le SAMU">
            <b>1515</b>
          </a>
        </div>
        <div className="urg">
          <span>Pompiers</span>
          <a href="tel:18" aria-label="Appeler les pompiers">
            <b>18</b>
          </a>
        </div>
        <div className="urg">
          <span>Police</span>
          <a href="tel:17" aria-label="Appeler la police">
            <b>17</b>
          </a>
        </div>
      </div>

      <h3>Autour de toi</h3>
      <div className="group">
        {[0, 2, 4].map((i) => (
          <div key={i} className="it">
            <span className="ico">
              <Icon color={g}>{KIND_PATHS[P[i].k]}</Icon>
            </span>
            <span className="t">
              <b>{P[i].n}</b>
              <span className="mu s13">{`${P[i].d} · ${P[i].q}`}</span>
              <Chip i={i} />
            </span>
            <button
              className="chev"
              onClick={() => openF(i, "home")}
              aria-label={"Voir la fiche : " + P[i].n}
            >
              ›
            </button>
          </div>
        ))}
      </div>
      <p className="note">Maquette : noms, distances et numéros d’exemple.</p>
    </>
  );
}
