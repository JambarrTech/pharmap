"use client";

import type { CSSProperties } from "react";
import AppHeader from "./AppHeader";
import { HeroCross, Icon, KIND_PATHS, PATH_CALENDAR, PATH_SEARCH, URGENCE_PATHS } from "./ui/icons";
import MapBackground from "./ui/MapBackground";
import { FILTER_CHIPS, URGENCE_NUMBERS } from "@/lib/data";
import { Skeleton, LoadingRegion, SkeletonRetry } from "./Skeleton";

const GREEN = "#0B7A53";
const sectionTitle: CSSProperties = {
  fontSize: 13,
  fontWeight: 700,
  color: "#5B6B63",
  margin: "26px 0 10px",
  fontFamily: "Manrope, sans-serif",
};

export function HomeSkeleton({
  onSearch,
  onRetry,
  long,
}: {
  onSearch?: (q: string) => void;
  onRetry?: () => void;
  long?: boolean;
}) {
  return (
    <>
      <div style={{ margin: "-26px -20px 0" }}>
        <AppHeader onSearch={onSearch} />
      </div>

      <LoadingRegion className="ann" label="Chargement des gardes et des annonces…">
        <div className="hero sk-hero">
          <HeroCross />
          <div style={{ position: "relative", zIndex: 1 }}>
            <span className="lab">
              <Skeleton style={{ width: 132, height: 16 }} />
            </span>
            <h2>
              <Skeleton className="sk-title" style={{ width: "62%", marginTop: 16 }} />
            </h2>
            <p>
              <Skeleton style={{ width: "78%", height: 18 }} />
            </p>
            <div className="btns">
              <span className="btn p sk sk-btn" />
              <span className="btn s sk sk-btn" />
            </div>
          </div>
        </div>
        {[0, 1, 2].map((i) => (
          <div key={i} className="ad sk-ad" aria-hidden="true">
            <span className="x2">
              <Skeleton style={{ width: 76, height: 76, borderRadius: 20 }} />
            </span>
            <span className="lab">
              <Skeleton style={{ width: 96, height: 16 }} />
            </span>
            <span className="t2">
              <Skeleton style={{ width: "70%", height: 26 }} />
            </span>
            <span className="p2">
              <Skeleton style={{ width: "55%", height: 18 }} />
            </span>
            <span className="cta sk sk-btn" />
          </div>
        ))}
      </LoadingRegion>
      <div className="dots" aria-hidden="true">
        {[0, 1, 2, 3].map((_, i) => (
          <span key={i} className={i === 0 ? "on" : ""} />
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 8, marginTop: 20 }}>
        {([
          { icon: KIND_PATHS.ph, label: "Pharmacies", action: undefined },
          { icon: KIND_PATHS.cs, label: "Santé", action: undefined },
          { icon: KIND_PATHS.ho, label: "Hôpital", action: undefined },
          { icon: PATH_CALENDAR, label: "Gardes", action: undefined },
        ] as const).map((c) => (
          <div
            key={c.label}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 8,
              fontFamily: "Manrope, sans-serif",
              color: "inherit",
              minWidth: 0,
            }}
          >
            <span
              style={{
                width: "100%",
                maxWidth: 76,
                height: 64,
                background: "#FFFFFF",
                border: "1px solid #E4ECE8",
                borderRadius: 20,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxSizing: "border-box",
              }}
            >
              <Icon color={GREEN} size={26} strokeWidth={1.9}>
                {c.icon}
              </Icon>
            </span>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#0D1F18", lineHeight: 1.2 }}>{c.label}</span>
          </div>
        ))}
      </div>

      <h3 style={sectionTitle}>Numéros d'urgence</h3>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          background: "#FFFFFF",
          border: "1px solid #E4ECE8",
          borderRadius: 20,
          overflow: "hidden",
        }}
      >
        {([
          { name: "SAMU", num: "1515" },
          { name: "Pompiers", num: "18" },
          { name: "Police", num: "17" },
        ] as const).map((item, idx) => (
          <a
            key={item.num}
            href={"tel:" + item.num}
            style={{
              color: "inherit",
              textDecoration: "none",
              padding: "14px 0",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 2,
              borderLeft: idx > 0 ? "1px solid #E4ECE8" : "none",
              fontFamily: "Manrope, sans-serif",
              WebkitTapHighlightColor: "transparent",
              background: "transparent",
              minWidth: 0,
            }}
          >
            <span style={{ fontSize: 12, fontWeight: 600, color: "#5B6B63", lineHeight: 1.2 }}>{item.name}</span>
            <span style={{ fontSize: 24, fontWeight: 800, color: "#B82E1B", letterSpacing: "-0.5px", lineHeight: 1.1 }}>{item.num}</span>
          </a>
        ))}
      </div>

      <h3 style={sectionTitle}>Autour de toi</h3>
      <div style={{ background: "#FFFFFF", border: "1px solid #E4ECE8", borderRadius: 22, overflow: "hidden" }}>
        <LoadingRegion label="Chargement des lieux à proximité…">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "14px 14px",
                borderBottom: i < 2 ? "1px solid #E4ECE8" : "none",
                fontFamily: "Manrope, sans-serif",
              }}
            >
              <span className="sk sk-dot" />
              <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 6 }}>
                <Skeleton style={{ width: "72%", height: 16 }} />
                <Skeleton style={{ width: "55%", height: 14 }} />
              </span>
              <span
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #E4ECE8",
                  borderRadius: 12,
                  padding: "8px 12px",
                  display: "inline-flex",
                  alignItems: "center",
                  flex: "0 0 auto",
                }}
              >
                <Skeleton style={{ width: 32, height: 14 }} />
              </span>
            </div>
          ))}
        </LoadingRegion>
      </div>

      {long && <SkeletonRetry onRetry={onRetry} />}
    </>
  );
}

export function GardesSkeleton({ onRetry, long }: { onRetry?: () => void; long?: boolean }) {
  return (
    <>
      <h1>Gardes</h1>
      <div className="mu s14" style={{ margin: "4px 0 0" }}>
        Les 7 prochains jours · Tivaouane
      </div>
      <LoadingRegion className="hero sk-hero" style={{ marginTop: 20 }} label="Chargement des gardes…">
        <HeroCross />
        <div style={{ position: "relative", zIndex: 1 }}>
          <span className="lab">
            <Skeleton style={{ width: 132, height: 16 }} />
          </span>
          <h2>
            <Skeleton className="sk-title" style={{ width: "62%", marginTop: 16 }} />
          </h2>
          <p>
            <Skeleton style={{ width: "78%", height: 18 }} />
          </p>
          <div className="btns">
            <span className="btn p sk sk-btn" />
            <span className="btn s sk sk-btn" />
          </div>
        </div>
      </LoadingRegion>
      <h3>Les jours suivants</h3>
      <LoadingRegion className="days" label="Chargement des sept prochains jours…">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="day" aria-hidden="true">
            <span className="sk sk-date" />
            <span className="t" style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 8 }}>
              <Skeleton style={{ width: "82%", height: 16 }} />
              <Skeleton style={{ width: "58%", height: 13 }} />
            </span>
            <button
              type="button"
              disabled
              className="btn s"
              style={{ flex: "none", height: 44, padding: "0 14px", borderRadius: 12, fontSize: 12, background: "#E4EEE8", color: "#5B6B63", cursor: "default" }}
            >
              Fiche
            </button>
          </div>
        ))}
      </LoadingRegion>
      {long && <SkeletonRetry onRetry={onRetry} />}
    </>
  );
}

export function FicheSkeleton({ onBack, onRetry, long }: { onBack: () => void; onRetry?: () => void; long?: boolean }) {
  return (
    <>
      <button type="button" className="back" onClick={onBack}>
        ‹ Retour
      </button>
      <LoadingRegion label="Chargement de la fiche…">
        <h1>
          <Skeleton className="sk-title" style={{ width: "72%" }} />
        </h1>
        <div className="mu s14" style={{ marginTop: 4 }}>
          <Skeleton style={{ width: 140, height: 16 }} />
        </div>
        <span className="chip" style={{ background: "#E4EEE8" }}>
          <Skeleton style={{ width: 60, height: 14 }} />
        </span>
        <div className="btns">
          <span className="btn p sk sk-btn" />
          <span className="btn s sk sk-btn" />
        </div>
        <div className="group" style={{ marginTop: 20 }}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="kv">
              <span className="sk sk-ico-sm" />
              <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 6 }}>
                <Skeleton style={{ width: 72, height: 12 }} />
                <Skeleton style={{ width: i % 2 ? "62%" : "78%", height: 16 }} />
              </div>
            </div>
          ))}
        </div>
      </LoadingRegion>
      {long && <SkeletonRetry onRetry={onRetry} />}
    </>
  );
}

export function UrgencesSkeleton({ onBack, onRetry, long }: { onBack: () => void; onRetry?: () => void; long?: boolean }) {
  return (
    <>
      <button type="button" className="back" onClick={onBack}>
        ‹ Retour
      </button>
      <h1>Urgences</h1>
      <div className="mu s14" style={{ margin: "4px 0 18px" }}>
        Appelle d'abord, puis rends-toi sur place.
      </div>
      <div className="days">
        {URGENCE_NUMBERS.map((n) => (
          <div key={n.num} className="day">
            <span className="ico3 red">
              <Icon color="#B82E1B">{URGENCE_PATHS[n.name]}</Icon>
            </span>
            <span className="t">
              <b>{n.name}</b>
              <span className="mu s13">Appel gratuit</span>
            </span>
            <a className="num" href={"tel:" + n.num} aria-label={"Appeler " + n.name}>
              {n.num}
            </a>
          </div>
        ))}
      </div>
      <h3>Structures de santé</h3>
      <LoadingRegion className="days" label="Chargement des structures de santé…">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="day" aria-hidden="true">
            <span className="sk sk-ico" />
            <span className="t" style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 8 }}>
              <Skeleton style={{ width: "80%", height: 16 }} />
              <Skeleton style={{ width: "56%", height: 13 }} />
            </span>
            <span style={{ width: 32, height: 44, flex: "none", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Skeleton style={{ width: 22, height: 22 }} />
            </span>
          </div>
        ))}
      </LoadingRegion>
      {long && <SkeletonRetry onRetry={onRetry} />}
    </>
  );
}

export function MapSkeleton({ chromeOnly = false }: { chromeOnly?: boolean }) {
  return (
    <LoadingRegion className={chromeOnly ? "sk-map-chrome" : "sk-map-bg"} label="Chargement de la carte…">
      {!chromeOnly && <MapBackground />}
      <div id="mtop">
        <label className="search">
          <span className="sbtn">
            <Icon color="#fff" size={18} strokeWidth={2} roundJoin={false}>
              {PATH_SEARCH}
            </Icon>
          </span>
          <input type="text" disabled aria-label="Rechercher sur la carte" placeholder="Rechercher sur la carte" />
        </label>
        <div className="chips">
          {FILTER_CHIPS.map(([val, label]) => (
            <button key={val} type="button" className="chipf" disabled>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div id="sheet" aria-hidden="true">
        <div className="hd">
          <Skeleton className="sk-title" style={{ width: "58%" }} />
          <Skeleton style={{ width: 52, height: 18 }} />
        </div>
        <div className="meta">
          <Skeleton style={{ width: "84%", height: 14 }} />
        </div>
        <div className="btns">
          <span className="btn p sk sk-btn" />
          <span className="btn s sk sk-btn" />
        </div>
      </div>
    </LoadingRegion>
  );
}
