"use client";

import { useEffect, useState } from "react";
import { useApp } from "../AppContext";

export default function Admin() {
  const { places, G, dt, go, saveGarde } = useApp();
  const pharmacies = places.filter((p) => p.k === "ph");
  const [pharmacy, setPharmacy] = useState(String(pharmacies[0]?.i ?? ""));
  const [day, setDay] = useState("0");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setPw(localStorage.getItem("pharmap_admin_pw") || "");
  }, []);

  const onSave = async () => {
    localStorage.setItem("pharmap_admin_pw", pw);
    setBusy(true);
    try {
      await saveGarde(+day, +pharmacy);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button className="back" onClick={() => go("gardes")}>
        ‹ Retour
      </button>
      <h1>Espace pharmacien</h1>
      <div className="mu s14" style={{ margin: "4px 0 18px" }}>
        Cet espace est protégé par un mot de passe (ADMIN_PASSWORD côté serveur).
      </div>
      <div className="group">
        <label className="lb" htmlFor="pw">
          Mot de passe admin
        </label>
        <input id="pw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Mot de passe" style={{ padding: "12px 14px", border: "1px solid var(--line)", borderRadius: 12, font: "inherit", width: "100%", marginBottom: 10 }} />
        <label className="lb" htmlFor="ap">
          Pharmacie
        </label>
        <select id="ap" value={pharmacy} onChange={(e) => setPharmacy(e.target.value)}>
          {pharmacies.map((p) => (
            <option key={p.i} value={p.i}>
              {p.n}
            </option>
          ))}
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
        <button className="btn p" onClick={onSave} disabled={busy}>
          {busy ? "Enregistrement…" : "Enregistrer la garde"}
        </button>
      </div>
    </>
  );
}
