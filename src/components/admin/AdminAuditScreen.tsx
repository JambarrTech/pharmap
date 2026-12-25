"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { RefreshCw, ScrollText, Search } from "lucide-react";
import { AlertBox, EmptyState, PageHead } from "./admin-ui";

type Entry = {
  id: number;
  userId: string | null;
  action: string;
  tableName: string;
  recordId: string | null;
  before: unknown;
  after: unknown;
  createdAt: string;
};

const TABLES = ["Place", "Announcement", "Garde"];

function pretty(v: unknown) {
  if (v == null) return "—";
  return JSON.stringify(v, null, 2);
}

function actionTone(action: string) {
  if (action.includes("delete") || action.includes("deactivate") || action.includes("expire")) return "no";
  if (action.includes("create") || action.includes("publish")) return "ok";
  if (action.includes("update")) return "info";
  return "muted";
}

export default function AdminAuditScreen() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [table, setTable] = useState("");
  const [q, setQ] = useState("");
  const [applied, setApplied] = useState({ table: "", q: "" });
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      const params = new URLSearchParams();
      if (applied.table) params.set("table", applied.table);
      if (applied.q) params.set("q", applied.q);
      const res = await fetch("/api/admin/audit?" + params.toString(), { credentials: "include", cache: "no-store" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((body as { error?: string }).error === "unauthorized" ? "Connexion admin requise." : "Impossible de charger le journal.");
      setEntries((body as { entries: Entry[] }).entries ?? []);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Erreur");
    } finally {
      setLoading(false);
    }
  }, [applied]);

  useEffect(() => { void load(); }, [load]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setApplied({ table, q: q.trim() });
  };

  return (
    <>
      <PageHead
        title="Journal d’audit"
        subtitle="Toutes les écritures administrateur, en lecture seule et infalsifiables."
        actions={
          <button type="button" className="adm-btn" onClick={() => void load()} disabled={loading}>
            <RefreshCw size={16} aria-hidden="true" />
            <span>{loading ? "Chargement…" : "Actualiser"}</span>
          </button>
        }
      />

      <form className="adm-card" onSubmit={submit} style={{ marginBottom: 18 }}>
        <div className="adm-filter-bar" style={{ marginBottom: 0 }}>
          <select className="adm-select" value={table} onChange={(e) => setTable(e.target.value)} aria-label="Filtrer par table">
            <option value="">Toutes les tables</option>
            {TABLES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <div className="adm-search-inline">
            <Search size={17} aria-hidden="true" />
            <input className="adm-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Action, table ou identifiant…" aria-label="Rechercher dans le journal" />
          </div>
          <button type="submit" className="adm-btn adm-btn-primary">Filtrer</button>
          {(applied.table || applied.q) && (
            <button type="button" className="adm-btn" onClick={() => { setTable(""); setQ(""); setApplied({ table: "", q: "" }); }}>Réinitialiser</button>
          )}
        </div>
      </form>

      {err && <AlertBox tone="no">{err}</AlertBox>}

      <section className="adm-card">
        <div className="adm-card-head">
          <h2 className="adm-card-title"><ScrollText size={18} aria-hidden="true" /> Évènements</h2>
          <span className="adm-badge muted plain">{entries.length} entrée(s)</span>
        </div>

        {loading && !entries.length ? (
          <div className="adm-stack" style={{ gap: 10 }}>{Array.from({ length: 6 }, (_, i) => <div key={i} className="adm-skeleton" style={{ height: 52 }} />)}</div>
        ) : entries.length ? (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Action</th>
                  <th>Table</th>
                  <th>Enregistrement</th>
                  <th>Utilisateur</th>
                  <th>Avant / après</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={e.id}>
                    <td style={{ whiteSpace: "nowrap" }}>{new Date(e.createdAt).toLocaleString("fr-FR")}</td>
                    <td><span className={"adm-badge " + actionTone(e.action)}>{e.action}</span></td>
                    <td>{e.tableName}</td>
                    <td className="adm-mono">{e.recordId ?? "—"}</td>
                    <td>{e.userId ?? "admin (mot de passe)"}</td>
                    <td style={{ minWidth: 220 }}>
                      <details>
                        <summary style={{ cursor: "pointer", color: "var(--adm-primary)", fontWeight: 800 }}>Voir les détails</summary>
                        <div className="adm-stack" style={{ gap: 8, marginTop: 8 }}>
                          <div>
                            <div className="adm-nav-label" style={{ color: "var(--adm-muted)", padding: 0 }}>Avant</div>
                            <pre className="adm-pre">{pretty(e.before)}</pre>
                          </div>
                          <div>
                            <div className="adm-nav-label" style={{ color: "var(--adm-muted)", padding: 0 }}>Après</div>
                            <pre className="adm-pre">{pretty(e.after)}</pre>
                          </div>
                        </div>
                      </details>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="Aucune entrée pour ces filtres" text="Essayez une autre table ou une autre recherche." />
        )}
      </section>

      <p className="adm-subtitle" style={{ marginTop: 14 }}>Le journal est append-only : aucune route de modification ou de suppression n’existe.</p>
    </>
  );
}
