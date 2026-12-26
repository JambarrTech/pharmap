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
  const { places, G, D, dt, go, loading, error, refresh } = useApp();
  const p = G[0] != null ? places.find((x) => x.i === G[0]) : undefined;
  const long = useLongLoading(loading);
  const show = useSkeletonGate(loading);
  const txt =
    "PharMap - Pharmacies de garde de la semaine\n" +
    G.map((id, i) => dt(i) + " : " + (id != null ? (places.find((x) => x.i === id)?.n ?? "?") : "aucune garde publiée")).join("\n");

  if ((show || loading) && !places.length) return <GardesSkeleton onRetry={refresh} long={long} />;
  if (!places.length) return <><h1>Gardes</h1><div className="sk-slow" role="alert" style={{ marginTop: 20 }}><span>{error ?? "Les gardes ne sont pas disponibles pour le moment."}</span><button type="button" onClick={() => void refresh()}>Réessayer</button></div></>;

  return (
    <>
      <h1>Gardes</h1>
      <OfflineBanner />
      <div className="mu s14" style={{ margin: "4px 0 0" }}>
        Les 7 prochains jours à Tivaouane
      </div>
      <div className="hero" style={{ marginTop: 20 }}>
        <span className="lab dot-pulse">De garde aujourd&apos;hui</span>
        {p ? (
          <>
            <h2>{p.n}</h2>
            <p>{`${p.q} · ${hoursLabel(p)}`}</p>
            <ActionButtons p={p} />
          </>
        ) : (
          <>
            <h2>Aucune garde publiée</h2>
            <p>Aucune garde n&apos;a été publiée pour aujourd&apos;hui. Consulte le planning ci-dessous ou appelle le 15.</p>
            <div className="btns">
              <button type="button" className="btn s" onClick={() => go("urgences")}>Numéros d&apos;urgence</button>
            </div>
          </>
        )}
      </div>

      <div className="days">
        {G.slice(1).map((id, i) => {
          const x = id != null ? places.find((z) => z.i === id) : undefined;
          const Dd = D(i + 1);
          const shortDay = dt(i + 1).split(" ")[0].slice(0, 3) + ".";
          return (
            <div key={i} className="day anim-enter" style={{ "--i": Math.min(i - 1, 6) } as CSSProperties}>
              <div className="dt">
                <b>{Dd.getDate()}</b>
                <span>{shortDay}</span>
              </div>
              <div className="t">
                {x ? (
                  <>
                    <b>{x.n}</b>
                    <span>{`${x.q} · ${Dd.getDate()}/${Dd.getMonth() + 1}`}</span>
                  </>
                ) : (
                  <>
                    <b>Aucune garde publiée</b>
                    <span>{`${Dd.getDate()}/${Dd.getMonth() + 1}`}</span>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="acts" style={{ marginTop: 28 }}>
        <button
          type="button"
          className="ab wa"
          onClick={() => {
            void trackEvent("whatsapp_share", { metadata: { screen: "gardes" } });
            window.location.href = "https://wa.me/?text=" + encodeURIComponent(txt);
          }}
        >
          <svg viewBox="0 0 24 24" fill="none" width="18" height="18" aria-hidden="true">
            <path d="M21 11.5a8.4 8.4 0 0 1-12.6 7.3L3 20l1.3-5.2A8.5 8.5 0 1 1 21 11.5Z" stroke="currentColor" strokeWidth="1.8" />
          </svg>
          Partager le planning
        </button>
      </div>
    </>
  );
}
