"use client";

import type { CSSProperties } from "react";
import { useApp } from "../AppContext";
import OfflineBanner from "../OfflineBanner";
import { GardesSkeleton } from "../ScreenSkeletons";
import { useLongLoading, useSkeletonGate } from "../Skeleton";
import ActionButtons from "../ui/ActionButtons";
import { trackEvent } from "@/lib/events";
import { hoursLabel } from "@/lib/utils";

export default function Gardes() {
  const { places, G, D, dt, go, openF, loading, error, refresh } = useApp();
  const p = G[0] != null ? places.find((x) => x.i === G[0]) : undefined;
  const long = useLongLoading(loading);
  const show = useSkeletonGate(loading);
  const txt =
    "PharMap - Pharmacies de garde de la semaine\n" +
    G.map((id, i) => dt(i) + " : " + (id != null ? (places.find((x) => x.i === id)?.n ?? "—") : "aucune garde publiée")).join("\n");

  if ((show || loading) && !places.length) return <GardesSkeleton onRetry={refresh} long={long} />;
  if (!places.length) return <><h1>Gardes</h1><div className="sk-slow" role="alert" style={{ marginTop: 20 }}><span>{error ?? "Les gardes ne sont pas disponibles pour le moment."}</span><button type="button" onClick={() => void refresh()}>Réessayer</button></div></>;

  return (
    <>
      <h1>Gardes</h1>
      <OfflineBanner />
      <div className="mu s14" style={{ margin: "4px 0 0" }}>
        Les 7 prochains jours · Tivaouane
      </div>
      <div className="hero" style={{ marginTop: 20 }}>
        <span className="lab dot-pulse">De garde aujourd'hui</span>
        {p ? (
          <>
            <h2>{p.n}</h2>
            <p>{`${p.q} · ${hoursLabel(p)}`}</p>
            <ActionButtons p={p} />
          </>
        ) : (
          <>
            <h2>Aucune garde publiée</h2>
            <p>Les pharmacies de garde du jour ne sont pas encore confirmées.</p>
          </>
        )}
      </div>
      <h3>Les jours suivants</h3>
      <div className="days">
        {G.map((id, i) => {
          if (!i) return null;
          const d = D(i);
          const pl = id != null ? places.find((x) => x.i === id) : undefined;
          return (
            <div key={i} className="day anim-enter" style={{ "--i": Math.min(i - 1, 6) } as CSSProperties}>
              <span className="dt">
                <b>{d.getDate()}</b>
                <span>{d.toLocaleDateString("fr-FR", { weekday: "short" })}</span>
              </span>
              <span className="t">
                {pl ? (
                  <>
                    <b>{pl.n}</b>
                    <span className="mu s13">{pl.q}</span>
                  </>
                ) : (
                  <span className="mu s13">Aucune garde publiée</span>
                )}
              </span>
              {pl && (
                <button type="button" className="chev" onClick={() => openF(pl.i, "gardes")} aria-label={"Voir la fiche : " + pl.n}>
                  ›
                </button>
              )}
            </div>
          );
        })}
      </div>
      <div className="btns" style={{ marginTop: 8 }}>
        <a className="btn p" target="_blank" rel="noopener" href={"https://wa.me/?text=" + encodeURIComponent(txt)} onClick={() => trackEvent("whatsapp_share")}>
          Partager sur WhatsApp
        </a>
      </div>
    </>
  );
}
