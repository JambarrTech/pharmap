"use client";

import { useApp } from "../AppContext";
import ActionButtons from "../ui/ActionButtons";
import { P } from "@/lib/data";

export default function Gardes() {
  const { G, D, dt, go, openF } = useApp();
  const p = P[G[0]];
  const txt =
    "PharMap – Pharmacies de garde de la semaine\n" + G.map((id, i) => dt(i) + " : " + P[id].n).join("\n");

  return (
    <>
      <h1>Gardes</h1>
      <div className="mu s14" style={{ margin: "4px 0 0" }}>
        Les 7 prochains jours à Tivaouane
      </div>
      <div className="hero" style={{ marginTop: 20 }}>
        <span className="lab">De garde aujourd’hui</span>
        <h2>{p.n}</h2>
        <p>{`${p.q} · Ouverte 24h/24`}</p>
        <ActionButtons p={p} />
      </div>
      <h3>Les jours suivants</h3>
      <div className="days">
        {G.map((id, i) => {
          if (!i) return null;
          const d = D(i);
          return (
            <div key={i} className="day">
              <span className="dt">
                <b>{d.getDate()}</b>
                <span>{d.toLocaleDateString("fr-FR", { weekday: "short" })}</span>
              </span>
              <span className="t">
                <b>{P[id].n}</b>
                <span className="mu s13">{P[id].q}</span>
              </span>
              <button
                className="chev"
                onClick={() => openF(id, "gardes")}
                aria-label={"Voir la fiche : " + P[id].n}
              >
                ›
              </button>
            </div>
          );
        })}
      </div>
      <div className="btns" style={{ marginTop: 8 }}>
        <a
          className="btn p"
          target="_blank"
          rel="noopener"
          href={"https://wa.me/?text=" + encodeURIComponent(txt)}
        >
          Partager sur WhatsApp
        </a>
      </div>
      <button className="link" onClick={() => go("admin")}>
        Espace pharmacien
      </button>
    </>
  );
}
