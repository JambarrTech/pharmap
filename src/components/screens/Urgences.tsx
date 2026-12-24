"use client";

import type { CSSProperties } from "react";
import { useApp } from "../AppContext";
import OfflineBanner from "../OfflineBanner";
import { UrgencesSkeleton } from "../ScreenSkeletons";
import { useLongLoading, useSkeletonGate } from "../Skeleton";
import { Icon, KIND_PATHS, URGENCE_PATHS } from "../ui/icons";
import { KL, URGENCE_NUMBERS } from "@/lib/data";

export default function Urgences() {
  const { places, go, openF, loading, error, refresh } = useApp();
  const long = useLongLoading(loading);
  const show = useSkeletonGate(loading);

  if ((show || loading) && !places.length) return <UrgencesSkeleton onBack={() => go("home")} onRetry={refresh} long={long} />;


  return (
    <>
      <button type="button" className="back" onClick={() => go("home")}>
        ‹ Retour
      </button>
      <OfflineBanner />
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
      <div className="days">
        {places.map((p, idx) =>
          p.k === "ph" ? null : (
            <div key={p.i} className="day anim-enter" style={{ "--i": Math.min(idx, 6) } as CSSProperties}>
              <span className="ico3">
                <Icon color="#0B7A53">{KIND_PATHS[p.k]}</Icon>
              </span>
              <span className="t">
                <b>{p.n}</b>
                <span className="mu s13">{`${KL[p.k]} · ${p.q}`}</span>
              </span>
              <button type="button" className="chev" onClick={() => openF(p.i, "urgences")} aria-label={"Voir la fiche : " + p.n}>
                ›
              </button>
            </div>
          ),
        )}
      </div>
    </>
  );
}

