"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, RefreshCw } from "lucide-react";
import { dakarDateKey, dayLabelIso } from "@/lib/time";
import { useAdminData } from "./AdminData";
import { AlertBox, EmptyState, PageHead } from "./admin-ui";

function dayParts(iso: string) {
  const d = new Date(`${iso}T12:00:00Z`);
  return {
    num: d.getUTCDate(),
    month: d.toLocaleDateString("fr-FR", { timeZone: "UTC", month: "short" }).replace(".", ""),
  };
}

export default function AdminGardes() {
  const { places, gardes, busy, loading, error, refresh, saveGarde } = useAdminData();
  const [status, setStatus] = useState("");

  const pharmacies = useMemo(() => places.filter((p) => p.k === "ph" && p.active !== false), [places]);
  const missing = gardes.filter((g) => !g.placeName).length;
  const rows = useMemo(() => {
    if (status === "ok") return gardes.filter((g) => g.placeName);
    if (status === "no") return gardes.filter((g) => !g.placeName);
    return gardes;
  }, [gardes, status]);

  return (
    <>
      <PageHead
        title="Planning des gardes"
        subtitle="Assignez une pharmacie de garde pour chacun des 7 prochains jours (heure de Dakar)."
        actions={
          <>
            <select className="adm-select" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filtrer par statut" style={{ width: "auto", minWidth: 170, height: 42 }}>
              <option value="">Tous les statuts</option>
              <option value="ok">Définies</option>
              <option value="no">Manquantes</option>
            </select>
            <button type="button" className="adm-btn" onClick={() => void refresh()} disabled={loading}>
              <RefreshCw size={16} aria-hidden="true" />
              <span>Actualiser</span>
            </button>
          </>
        }
      />

      {error && <AlertBox tone="no">{error}</AlertBox>}
      {pharmacies.length === 0 ? (
        <AlertBox tone="no">
          Aucune pharmacie active.{" "}
          <Link href="/admin/lieux" className="adm-btn-link" style={{ color: "inherit", textDecoration: "underline" }}>Ajouter une pharmacie</Link>
        </AlertBox>
      ) : missing > 0 ? (
        <AlertBox tone="no">{missing} jour(s) sans pharmacie de garde sur les 7 prochains jours.</AlertBox>
      ) : (
        <AlertBox tone="ok">Les 7 prochains jours sont entièrement couverts.</AlertBox>
      )}

      <div className="adm-card">
        <div className="adm-card-head">
          <div>
            <h2 className="adm-card-title"><CalendarDays size={18} aria-hidden="true" /> Gardes des 7 prochains jours</h2>
            <p className="adm-card-desc">Les modifications sont enregistrées immédiatement et tracées dans le journal d’audit.</p>
          </div>
          <span className="adm-badge muted plain">{rows.length} jour(s)</span>
        </div>

        {loading && !gardes.length ? (
          <div className="adm-stack" style={{ gap: 10 }}>
            {Array.from({ length: 7 }, (_, i) => <div key={i} className="adm-skeleton" style={{ height: 58 }} />)}
          </div>
        ) : rows.length ? (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Pharmacie de garde</th>
                  <th>Statut</th>
                  <th>Modifier</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((g) => {
                  const idx = gardes.findIndex((x) => x.date === g.date);
                  const p = dayParts(g.date);
                  return (
                    <tr key={g.date}>
                      <td>
                        <div className="adm-row" style={{ gap: 12, flexWrap: "nowrap" }}>
                          <span className="adm-day-box" aria-hidden="true"><b>{p.num}</b><small>{p.month}</small></span>
                          <div>
                            <div className="adm-item-title" style={{ textTransform: "capitalize" }}>{dayLabelIso(g.date)}</div>
                            <div className="adm-item-sub adm-mono">{g.date}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ minWidth: 200 }}>{g.placeName ?? <span style={{ color: "var(--adm-muted)" }}>Non définie</span>}</td>
                      <td><span className={"adm-badge " + (g.placeName ? "ok" : "no")}>{g.placeName ? "Définie" : "Manquante"}</span></td>
                      <td style={{ minWidth: 240 }}>
                        <select
                          className="adm-select"
                          value={g.placeId ?? ""}
                          onChange={(e) => { if (e.target.value) void saveGarde(idx, Number(e.target.value)); }}
                          disabled={busy || pharmacies.length === 0}
                          aria-label={"Choisir la pharmacie pour le " + g.date}
                        >
                          <option value="">— Choisir une pharmacie —</option>
                          {pharmacies.map((ph) => <option key={ph.i} value={ph.i}>{ph.n}</option>)}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="Aucune garde à afficher" text="Ajustez le filtre ou actualisez les données." />
        )}
      </div>
    </>
  );
}
