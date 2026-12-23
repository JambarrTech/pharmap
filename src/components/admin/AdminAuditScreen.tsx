"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAdminAuth } from "./AdminAuth";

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

export default function AdminAuditScreen() {
  const { pw } = useAdminAuth();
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
      const res = await fetch("/api/admin/audit?" + params.toString(), { headers: { "x-admin-password": pw }, cache: "no-store" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((body as { error?: string }).error === "unauthorized" ? "Mot de passe admin requis ou incorrect." : "Impossible de charger le journal.");
      setEntries((body as { entries: Entry[] }).entries ?? []);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Erreur");
    } finally {
      setLoading(false);
    }
  }, [applied, pw]);

  useEffect(() => { void load(); }, [load]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setApplied({ table, q: q.trim() });
  };

  return (
    <>
      <div style={S.top}>
        <div>
          <h1 style={S.h1}>Journal d’audit</h1>
          <p style={S.sub}>Toutes les écritures admin, en lecture seule.</p>
        </div>
        <button type="button" style={S.btn} onClick={() => void load()} disabled={loading}>{loading ? "Chargement…" : "Actualiser"}</button>
      </div>

      <form onSubmit={submit} style={S.filters}>
        <select value={table} onChange={(e) => setTable(e.target.value)} style={S.input} aria-label="Filtrer par table">
          <option value="">Toutes les tables</option>
          {TABLES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Action, table ou identifiant…" style={S.input} aria-label="Rechercher dans le journal" />
        <button type="submit" style={{ ...S.btn, background: "var(--primary)", color: "var(--surface)", borderColor: "var(--primary)" }}>Filtrer</button>
      </form>

      {err && <div role="alert" style={S.alert}>{err}</div>}

      <div style={S.card}>
        {entries.length ? (
          <div style={{ overflowX: "auto" }}>
            <table style={S.table}>
              <thead>
                <tr>
                  <th style={S.th}>Date</th>
                  <th style={S.th}>Action</th>
                  <th style={S.th}>Table</th>
                  <th style={S.th}>Enregistrement</th>
                  <th style={S.th}>Utilisateur</th>
                  <th style={S.th}>Avant / après</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={e.id}>
                    <td style={{ ...S.td, whiteSpace: "nowrap" }}>{new Date(e.createdAt).toLocaleString("fr-FR")}</td>
                    <td style={S.td}><span style={S.badge}>{e.action}</span></td>
                    <td style={S.td}>{e.tableName}</td>
                    <td style={S.td}>{e.recordId ?? "—"}</td>
                    <td style={S.td}>{e.userId ?? "admin (mot de passe)"}</td>
                    <td style={S.td}>
                      <details>
                        <summary style={{ cursor: "pointer", color: "var(--primary)", fontWeight: 700 }}>Voir</summary>
                        <div style={{ display: "grid", gap: 8, marginTop: 8, minWidth: 240 }}>
                          <div>
                            <div style={S.diffLabel}>Avant</div>
                            <pre style={S.pre}>{pretty(e.before)}</pre>
                          </div>
                          <div>
                            <div style={S.diffLabel}>Après</div>
                            <pre style={S.pre}>{pretty(e.after)}</pre>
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
          <div style={S.empty}>{loading ? "Chargement…" : "Aucune entrée pour ces filtres."}</div>
        )}
      </div>
      <p style={S.note}>Le journal est append-only : aucune route de modification ou de suppression n’existe.</p>
    </>
  );
}

const S: Record<string, React.CSSProperties> = {
  top: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, marginBottom: 18, flexWrap: "wrap" },
  h1: { margin: 0, fontSize: 30, fontWeight: 800, letterSpacing: "-.8px" },
  sub: { margin: "4px 0 0", color: "var(--text-secondary)", fontSize: 14 },
  filters: { display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 },
  input: { height: 44, padding: "0 12px", borderRadius: 12, border: "1px solid var(--border)", background: "var(--surface)", font: "inherit", fontSize: 14, color: "var(--text-primary)", minWidth: 180, flex: "1 1 200px", boxSizing: "border-box" },
  btn: { height: 44, padding: "0 16px", borderRadius: 12, border: "1px solid var(--border)", background: "var(--surface)", color: "var(--primary-dark)", fontWeight: 700, cursor: "pointer", font: "inherit" },
  card: { background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 20, padding: 8, boxShadow: "0 3px 0 var(--border),0 10px 14px -8px rgba(6,78,74,.12)" },
  table: { width: "100%", borderCollapse: "collapse", fontSize: 13 },
  th: { textAlign: "left", padding: "12px 10px", borderBottom: "1px solid var(--border)", color: "var(--text-secondary)", fontSize: 12, fontWeight: 800, whiteSpace: "nowrap" },
  td: { padding: "12px 10px", borderBottom: "1px solid var(--border)", verticalAlign: "top" },
  badge: { display: "inline-flex", padding: "4px 9px", borderRadius: 999, background: "var(--mint)", color: "var(--primary-dark)", fontWeight: 700, fontSize: 12 },
  diffLabel: { fontSize: 11, fontWeight: 800, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: ".5px", marginBottom: 4 },
  pre: { margin: 0, padding: 10, background: "var(--background)", borderRadius: 10, fontSize: 11, lineHeight: 1.5, maxHeight: 220, overflow: "auto", whiteSpace: "pre-wrap", wordBreak: "break-word" },
  empty: { color: "var(--text-secondary)", fontSize: 13, padding: 16 },
  alert: { background: "var(--danger-soft)", color: "var(--danger)", borderRadius: 14, padding: "12px 14px", fontSize: 13, fontWeight: 600, marginBottom: 16 },
  note: { marginTop: 12, color: "var(--text-secondary)", fontSize: 12 },
};
