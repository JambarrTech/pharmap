"use client";

import type { CSSProperties } from "react";
import AppHeader from "./AppHeader";
import { HeroCross, Icon, KIND_PATHS, PATH_CALENDAR, PATH_SEARCH, URGENCE_PATHS } from "./ui/icons";
import { FILTER_CHIPS, URGENCE_NUMBERS } from "@/lib/data";
import { Skeleton, SkeletonRow, LoadingRegion, SkeletonRetry } from "./Skeleton";
import { T } from "@/lib/design";

const GREEN = T.primary;
const sectionTitle: CSSProperties = {
  fontSize: 13,
  fontWeight: 700,
  color: T.textSecondary,
  margin: "26px 0 10px",
  fontFamily: "Manrope, sans-serif",
};

const SHORTCUTS = [
  { icon: KIND_PATHS.ph, label: "Pharmacies" },
  { icon: KIND_PATHS.cs, label: "Santé" },
  { icon: KIND_PATHS.ho, label: "Hôpital" },
  { icon: PATH_CALENDAR, label: "Gardes" },
] as const;

const URGENCES = [
  { name: "SAMU", num: "1515" },
  { name: "Pompiers", num: "18" },
  { name: "Police", num: "17" },
] as const;

function Shortcuts() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 8, marginTop: 20 }}>
      {SHORTCUTS.map((c) => (
        <div
          key={c.label}
          style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, fontFamily: "Manrope, sans-serif", minWidth: 0 }}
        >
          <span
            style={{
              width: "100%",
              maxWidth: 76,
              height: 64,
              background: T.surface,
              border: "1px solid var(--border)",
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
          <span style={{ fontSize: 12, fontWeight: 700, color: T.textPrimary, lineHeight: 1.2 }}>{c.label}</span>
        </div>
      ))}
    </div>
  );
}

function UrgencyBanner() {
  return (
    <>
      <h3 style={sectionTitle}>Numéros d'urgence</h3>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          background: T.surface,
          border: "1px solid var(--border)",
          borderRadius: 20,
          overflow: "hidden",
        }}
      >
        {URGENCES.map((item, idx) => (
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
              borderLeft: idx > 0 ? "1px solid var(--border)" : "none",
              fontFamily: "Manrope, sans-serif",
              WebkitTapHighlightColor: "transparent",
              background: "transparent",
              minWidth: 0,
            }}
          >
            <span style={{ fontSize: 12, fontWeight: 600, color: T.textSecondary, lineHeight: 1.2 }}>{item.name}</span>
            <span style={{ fontSize: 24, fontWeight: 800, color: T.danger, letterSpacing: "-0.5px", lineHeight: 1.1 }}>{item.num}</span>
          </a>
        ))}
      </div>
    </>
  );
}

function RealUrgencies() {
  return (
    <div className="days">
      {URGENCE_NUMBERS.map((n) => (
        <div key={n.num} className="day">
          <span className="ico3 red">
            <Icon color={T.danger}>{URGENCE_PATHS[n.name]}</Icon>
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
  );
}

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
      <LoadingRegion label="Chargement des gardes…">
        <div className="hero sk-hero" style={{ height: 232, marginTop: 16, borderRadius: 26 }}>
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
              <Skeleton className="sk-btn" style={{ flex: 1 }} />
              <Skeleton className="sk-btn" style={{ flex: 1 }} />
            </div>
          </div>
        </div>
      </LoadingRegion>
      <div className="dots" aria-hidden="true">
        {[0, 1, 2, 3].map((_, i) => (
          <span key={i} className={i === 0 ? "on" : ""} />
        ))}
      </div>

      <Shortcuts />
      <UrgencyBanner />

      <h3 style={sectionTitle}>Autour de toi</h3>
      <div className="group">
        <LoadingRegion label="Chargement des lieux à proximité…">
          {[0, 1, 2].map((i) => (
            <SkeletonRow key={i} />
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
      <div className="group" style={{ marginTop: 20 }}>
        <LoadingRegion label="Chargement des gardes…">
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <SkeletonRow key={i} />
          ))}
        </LoadingRegion>
      </div>
      <div className="btns" style={{ marginTop: 20 }}>
        <LoadingRegion style={{ flex: 1 }} label="Chargement du partage…">
          <Skeleton className="sk-btn" style={{ width: "100%" }} />
        </LoadingRegion>
      </div>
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
          <Skeleton style={{ width: "65%", height: 32 }} />
        </h1>
        <div className="mu s14" style={{ marginTop: 4 }}>
          <Skeleton style={{ width: "40%", height: 14 }} />
        </div>
        <div className="chip" style={{ background: T.border }}>
          <Skeleton style={{ width: "46%", height: 24, borderRadius: 10 }} />
        </div>
        <div className="btns">
          <Skeleton className="sk-btn" style={{ flex: 1 }} />
          <Skeleton className="sk-btn" style={{ flex: 1 }} />
        </div>
        <div className="group" style={{ marginTop: 20 }}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="kv">
              <Skeleton className="sk-ico-sm" />
              <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 6 }}>
                <Skeleton style={{ width: "30%", height: 12 }} />
                <Skeleton style={{ width: "65%", height: 16 }} />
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
      <RealUrgencies />
      <h3>Structures de santé</h3>
      <div className="group">
        <LoadingRegion label="Chargement des structures de santé…">
          <SkeletonRow />
          <SkeletonRow />
        </LoadingRegion>
      </div>
      {long && <SkeletonRetry onRetry={onRetry} />}
    </>
  );
}

export function MapSkeleton({ veil = true, sheetOnly = false }: { veil?: boolean; sheetOnly?: boolean }) {
  return (
    <>
      {veil && <div className="sk-map-veil" aria-hidden="true" />}
      {!sheetOnly && (
        <LoadingRegion id="mtop" label="Chargement de la carte…">
          <label className="search">
            <span className="sbtn">
              <Icon color={T.surface} size={18} strokeWidth={2} roundJoin={false}>
                {PATH_SEARCH}
              </Icon>
            </span>
            <input id="mq" type="text" aria-label="Rechercher sur la carte" placeholder="Rechercher sur la carte" />
          </label>
          <div className="chips">
            {FILTER_CHIPS.map(([val, label]) => (
              <button key={val} type="button" className="chipf" disabled>
                {label}
              </button>
            ))}
          </div>
        </LoadingRegion>
      )}
      <LoadingRegion id="sheet" label="Chargement de la fiche…">
        <Skeleton style={{ width: "60%", height: 22 }} />
        <div style={{ marginTop: 10 }}>
          <Skeleton style={{ width: "80%", height: 14 }} />
        </div>
        <div style={{ marginTop: 14 }}>
          <Skeleton style={{ width: "36%", height: 22, borderRadius: 11 }} />
        </div>
        <div className="btns">
          <Skeleton className="sk-btn" style={{ flex: 1 }} />
          <Skeleton className="sk-btn" style={{ flex: 1 }} />
        </div>
      </LoadingRegion>
    </>
  );
}
