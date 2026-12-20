"use client";

import { useApp } from "../AppContext";
import { Icon, KIND_PATHS, URGENCE_PATHS } from "../ui/icons";
import { KL, P, URGENCE_NUMBERS } from "@/lib/data";

export default function Urgences() {
  const { go, openF } = useApp();

  return (
    <>
      <button className="back" onClick={() => go("home")}>
        ‹ Retour
      </button>
      <h1>Urgences</h1>
      <div className="mu s14" style={{ margin: "4px 0 18px" }}>
        Appelle d’abord, puis rends-toi sur place.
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
        {P.map((p, i) =>
          p.k === "ph" ? null : (
            <div key={i} className="day">
              <span className="ico3">
                <Icon color="#0B7A53">{KIND_PATHS[p.k]}</Icon>
              </span>
              <span className="t">
                <b>{p.n}</b>
                <span className="mu s13">{`${KL[p.k]} · ${p.q}`}</span>
              </span>
              <button
                className="chev"
                onClick={() => openF(i, "urgences")}
                aria-label={"Voir la fiche : " + p.n}
              >
                ›
              </button>
            </div>
          ),
        )}
      </div>
    </>
  );
}
