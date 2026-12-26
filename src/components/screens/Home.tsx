"use client";

import { useState, type CSSProperties, type UIEvent } from "react";
import { useApp } from "../AppContext";
import { HomeSkeleton } from "../ScreenSkeletons";
import { useLongLoading, useSkeletonGate } from "../Skeleton";
import AppHeader from "../AppHeader";
import OfflineBanner from "../OfflineBanner";
import ActionButtons from "../ui/ActionButtons";
import { ANNOUNCEMENT_PATHS, HeroCross, Icon, KIND_PATHS, PATH_CALENDAR } from "../ui/icons";
import { hoursLabel, placeDistance, sortByProximity } from "@/lib/utils";

const GREEN = "#0B7A53";

export default function Home() {
  const { places, announcements, G, go, openF, setF, setQ, pos, loading, error, refresh } = useApp();
  const p = G[0] != null ? places.find((x) => x.i === G[0]) : undefined;
  const [dot, setDot] = useState(0);
  const long = useLongLoading(loading);
  const show = useSkeletonGate(loading);

  const handleSearch = (q: string) => {
    setQ(q.trim().toLowerCase());
    setF("all");
    go("carte");
  };

  const onCarouselScroll = (e: UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const first = el.firstElementChild as HTMLElement | null;
    if (!first) return;
    setDot(Math.round(el.scrollLeft / (first.offsetWidth + 12)));
  };

  if ((show || loading) && !places.length) return <HomeSkeleton onSearch={handleSearch} onRetry={refresh} long={long} />;
  if (!places.length) {
    return (
      <>
        <div style={{ margin: "-26px -20px 0" }}><AppHeader onSearch={handleSearch} /></div>
        <div className="sk-slow" role="alert" style={{ marginTop: 20 }}>
          <span>{error ?? "Les données ne sont pas disponibles pour le moment."}</span>
          <button type="button" onClick={() => void refresh()}>Réessayer</button>
        </div>
      </>
    );
  }

  const sectionTitle: CSSProperties = {
    fontSize: 13,
    fontWeight: 700,
    color: "#5B6B63",
    margin: "26px 0 10px",
    fontFamily: "Manrope, sans-serif",
  };

  return (
    <>
      <div style={{ margin: "-26px -20px 0" }}>
        <AppHeader onSearch={handleSearch} />
      </div>
      <OfflineBanner />

      <div className="ann" id="car" onScroll={onCarouselScroll}>
        {p ? (
          <div className="hero">
            <HeroCross className="cross-float" />
            <div style={{ position: "relative", zIndex: 1 }}>
              <span className="lab dot-pulse">De garde aujourd’hui</span>
              <h2>{p.n}</h2>
              <p>{p.q + " · " + hoursLabel(p)}</p>
              <ActionButtons p={p} />
            </div>
          </div>
        ) : (
          <div className="hero">
            <HeroCross className="cross-float" />
            <div style={{ position: "relative", zIndex: 1 }}>
              <span className="lab">De garde aujourd’hui</span>
              <h2>Aucune garde publiée</h2>
              <p>Consulte la liste des pharmacies et appelle en cas d’urgence.</p>
            </div>
          </div>
        )}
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
              <button type="button" className="cta" onClick={() => openF(a.i, "home")} aria-label={"Voir la fiche : " + (place?.n ?? "")}>
                <span>{place?.n ?? "Voir le lieu"}</span>
                <i aria-hidden="true">›</i>
              </button>
            </div>
          );
        })}
      </div>
      <div className="dots" aria-hidden="true">
        {[...(p ? [0] : []), ...announcements].map((_, i) => (
          <span key={i} className={i === dot ? "on" : ""} />
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 8, marginTop: 20 }}>
        {([
          { icon: KIND_PATHS.ph, label: "Pharmacies", action: () => { setF("ph"); go("carte"); } },
          { icon: KIND_PATHS.cs, label: "Santé", action: () => { setF("cs"); go("carte"); } },
          { icon: KIND_PATHS.ho, label: "Hôpital", action: () => { setF("ho"); go("carte"); } },
          { icon: PATH_CALENDAR, label: "Gardes", action: () => go("gardes") },
        ] as const).map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={c.action}
            style={{
              background: "transparent",
              border: "none",
              padding: 0,
              margin: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 8,
              cursor: "pointer",
              fontFamily: "Manrope, sans-serif",
              color: "inherit",
              WebkitAppearance: "none",
              appearance: "none",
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
          </button>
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
        {sortByProximity(places, pos)
          .slice(0, 3)
          .map((pl, idx, arr) => (
            <div
              key={pl.i}
              className="anim-enter"
              style={{
                "--i": Math.min(idx, 6),
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "14px 14px",
                borderBottom: idx < arr.length - 1 ? "1px solid #E4ECE8" : "none",
                fontFamily: "Manrope, sans-serif",
              } as CSSProperties}
            >
              <span
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 14,
                  background: "#FFFFFF",
                  border: "1px solid #E4ECE8",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flex: "0 0 auto",
                  boxSizing: "border-box",
                }}
              >
                <Icon color={GREEN} size={22} strokeWidth={1.9}>
                  {KIND_PATHS[pl.k]}
                </Icon>
              </span>
              <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                <span style={{ fontSize: 14, fontWeight: 700, color: "#0D1F18", lineHeight: 1.25, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{pl.n}</span>
                <span style={{ fontSize: 12, fontWeight: 500, color: "#5B6B63", lineHeight: 1.25, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{pl.q + " · " + placeDistance(pl, pos).text}</span>
              </span>
              <button
                type="button"
                onClick={() => openF(pl.i, "home")}
                aria-label={"Voir la fiche : " + pl.n}
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #E4ECE8",
                  borderRadius: 12,
                  padding: "8px 12px",
                  fontSize: 12,
                  fontWeight: 700,
                  color: "#0A4D3A",
                  cursor: "pointer",
                  fontFamily: "Manrope, sans-serif",
                  flex: "0 0 auto",
                  WebkitAppearance: "none",
                  appearance: "none",
                  lineHeight: 1.2,
                }}
              >
                Fiche
              </button>
            </div>
          ))}
      </div>
    </>
  );
}

