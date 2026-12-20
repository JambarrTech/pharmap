"use client";

import { useState } from "react";
import { useApp } from "../AppContext";
import { P } from "@/lib/data";

export default function Admin() {
  const { G, dt, go, saveGarde } = useApp();
  const [pharmacy, setPharmacy] = useState("0");
  const [day, setDay] = useState("0");

  return (
    <>
      <button className="back" onClick={() => go("gardes")}>
        ‹ Retour
      </button>
      <h1>Espace pharmacien</h1>
      <div className="mu s14" style={{ margin: "4px 0 18px" }}>
        Démonstration : dans la vraie plateforme, cet espace est protégé par une connexion.
      </div>
      <div className="group">
        <label className="lb" htmlFor="ap">
          Pharmacie
        </label>
        <select id="ap" value={pharmacy} onChange={(e) => setPharmacy(e.target.value)}>
          {P.map((p, i) =>
            p.k === "ph" ? (
              <option key={i} value={i}>
                {p.n}
              </option>
            ) : null,
          )}
        </select>
        <label className="lb" htmlFor="ad">
          Jour de garde
        </label>
        <select id="ad" value={day} onChange={(e) => setDay(e.target.value)}>
          {G.map((_, i) => (
            <option key={i} value={i}>
              {dt(i)}
            </option>
          ))}
        </select>
      </div>
      <div className="btns" style={{ marginTop: 20 }}>
        <button className="btn p" onClick={() => saveGarde(+day, +pharmacy)}>
          Enregistrer la garde
        </button>
      </div>
    </>
  );
}
