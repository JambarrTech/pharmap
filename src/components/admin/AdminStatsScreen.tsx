"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAdminAuth } from "./AdminAuth";

type Row = { type: string; count: number };
type Named = { name: string; count: number };
type QueryRow = { query: string; count: number };

type Stats = {
  generatedAt: string;
  places: number;
  pharmacies: number;
  announcements: number;
  todayGarde: string | null;
  missingDays: number;
  lastPublication: string | null;
  pendingRequests: number;
  events7: Row[];
  events30: Row[];
  daily: { day: string; count: number }[];
  topPlaces: Named[];
  topSearches: QueryRow[];
  noResult: QueryRow[];
  awaQuestions: number;
  auditCount: number;
};

const LABELS: Record<string, string> = {
  screen_view: "Vues d’écran",
  call_click: "Appels",
  route_click: "Itinéraires",
  whatsapp_share: "Partages WhatsApp",
  search: "Recherches",
  search_no_result: "Recherches sans résultat",
  awa_question: "Questions Awa",
};

const label = (t: string) => LABELS[t] ?? t;

function Card({ children }: { children: React.ReactNode }) {
  return <div style={S.card}>{children}</div>;
}

function Empty({ children }: { children: React.ReactNode }) {
  return <div style={S.empty}>{children}</div>;
}

export default function AdminStatsScreen() {
  const { pw } = useAdminAuth();
  const [data, setData] = useState<Stats | null>(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      const res = await fetch("/api/admin/stats", { headers: { "x-admin-password": pw }, cache: "no-store" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((body as { error?: string }).error === "unauthorized" ? "Mot de passe admin requis ou incorrect." : "Impossible de charger les statistiques.");
      setData(body as Stats);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Erreur");
    } finally {
      setLoading(false);
    }
  }, [pw]);

  useEffect(() => { void load(); }, [load]);

  const activity = (data?.events7 ?? []).map((r) => ({ ...r, name: label(r.type) }));
  const daily = (data?.daily ?? []).map((d) => ({ ...d, label: d.day.slice(5) }));

  return (
    <>
      <div style={S.top}>
        <div>
          <h1 style={S.h1}>Statistiques</h1>
          <p style={S.sub}>Activité anonyme sur 7 et 30 jours.</p>
        </div>
        <button type="button" style={S.btn} onClick={() => void load()} disabled={loading}>{loading ? "Chargement…" : "Actualiser"}</button>
      </div>

      {err && <div role="alert" style={S.alert}>{err}</div>}

      {data && (
        <>
          <div style={S.stats}>
            <Card><div style={S.statLabel}>Lieux publiés</div><div style={S.statValue}>{data.places}</div><div style={S.statSub}>{data.pharmacies} pharmacies</div></Card>
            <Card><div style={S.statLabel}>Garde aujourd’hui</div><div style={S.statValue}>{data.todayGarde ?? "—"}</div><div style={S.statSub}>{data.todayGarde ? "Assurée" : "Aucune garde définie"}</div></Card>
            <Card><div style={S.statLabel}>Jours sans garde</div><div style={{ ...S.statValue, color: data.missingDays ? "var(--danger)" : "var(--primary)" }}>{data.missingDays}</div><div style={S.statSub}>sur les 7 prochains jours</div></Card>
            <Card><div style={S.statLabel}>Demandes en attente</div><div style={S.statValue}>{data.pendingRequests}</div><div style={S.statSub}>à valider</div></Card>
            <Card><div style={S.statLabel}>Annonces actives</div><div style={S.statValue}>{data.announcements}</div><div style={S.statSub}>dans le carrousel</div></Card>
          </div>

          <div style={{ ...S.alert, ...(data.missingDays ? S.alertRed : S.alertOk) }}>
            {data.missingDays
              ? `Attention : ${data.missingDays} jour(s) sans garde sur les 7 prochains jours.`
              : "Les 7 prochains jours sont couverts."}{" "}
            Dernière publication : {data.lastPublication ? new Date(data.lastPublication).toLocaleString("fr-FR") : "aucune"}.
          </div>

          <div style={S.grid2}>
            <Card>
              <h2 style={S.h2}>Activité sur 7 jours</h2>
              {activity.length ? (
                <div style={{ width: "100%", height: 280 }}>
                  <ResponsiveContainer>
                    <BarChart data={activity} margin={{ top: 8, right: 8, left: -18, bottom: 8 }}>
                      <CartesianGrid stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: "var(--text-secondary)" }} interval={0} angle={-18} textAnchor="end" height={54} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--text-secondary)" }} />
                      <Tooltip />
                      <Bar dataKey="count" name="Évènements" fill="var(--primary)" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : <Empty>Aucun évènement enregistré sur 7 jours.</Empty>}
            </Card>

            <Card>
              <h2 style={S.h2}>Volume quotidien sur 30 jours</h2>
              {daily.length ? (
                <div style={{ width: "100%", height: 280 }}>
                  <ResponsiveContainer>
                    <LineChart data={daily} margin={{ top: 8, right: 8, left: -18, bottom: 8 }}>
                      <CartesianGrid stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--text-secondary)" }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--text-secondary)" }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="count" name="Évènements" stroke="var(--primary-dark)" strokeWidth={3} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : <Empty>Aucun évènement sur 30 jours.</Empty>}
            </Card>

            <Card>
              <h2 style={S.h2}>Lieux les plus consultés</h2>
              {data.topPlaces.length ? (
                <div style={{ width: "100%", height: 260 }}>
                  <ResponsiveContainer>
                    <BarChart data={data.topPlaces} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
                      <CartesianGrid stroke="var(--border)" horizontal={false} />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "var(--text-secondary)" }} />
                      <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 11, fill: "var(--text-secondary)" }} />
                      <Tooltip />
                      <Bar dataKey="count" name="Clics" fill="var(--primary)" radius={[0, 8, 8, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : <Empty>Aucun clic Appeler/Itinéraire enregistré.</Empty>}
            </Card>

            <Card>
              <h2 style={S.h2}>Recherches</h2>
              <h3 style={S.h3}>Les plus fréquentes</h3>
              {data.topSearches.length ? data.topSearches.map((r) => (
                <div key={r.query} style={S.listRow}><span>{r.query}</span><b>{r.count}</b></div>
              )) : <Empty>Aucune recherche enregistrée.</Empty>}
              <h3 style={S.h3}>Sans résultat</h3>
              {data.noResult.length ? data.noResult.map((r) => (
                <div key={r.query} style={S.listRow}><span style={{ color: "var(--danger)" }}>{r.query}</span><b>{r.count}</b></div>
              )) : <Empty>Aucune recherche sans résultat.</Empty>}
            </Card>
          </div>

          <div style={S.footer}>
            {data.awaQuestions} question(s) Awa · {data.auditCount} entrée(s) d’audit · généré le {new Date(data.generatedAt).toLocaleString("fr-FR")}
          </div>
        </>
      )}

      {!data && !err && <Empty>Chargement des statistiques…</Empty>}
    </>
  );
}

const S: Record<string, React.CSSProperties> = {
  top: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, marginBottom: 18, flexWrap: "wrap" },
  h1: { margin: 0, fontSize: 30, fontWeight: 800, letterSpacing: "-.8px" },
  sub: { margin: "4px 0 0", color: "var(--text-secondary)", fontSize: 14 },
  h2: { margin: "0 0 14px", fontSize: 17, fontWeight: 800, letterSpacing: "-.2px" },
  h3: { margin: "18px 0 8px", fontSize: 13, fontWeight: 800, color: "var(--text-secondary)" },
  btn: { height: 44, padding: "0 16px", borderRadius: 12, border: "1px solid var(--border)", background: "var(--surface)", color: "var(--primary-dark)", fontWeight: 700, cursor: "pointer", font: "inherit" },
  card: { background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 20, padding: 16, boxShadow: "0 3px 0 var(--border),0 10px 14px -8px rgba(6,78,74,.12)" },
  stats: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12, marginBottom: 16 },
  statLabel: { fontSize: 13, fontWeight: 700, color: "var(--text-secondary)" },
  statValue: { fontSize: 28, fontWeight: 800, marginTop: 8, lineHeight: 1.1, wordBreak: "break-word" },
  statSub: { fontSize: 12, color: "var(--text-secondary)", marginTop: 6 },
  grid2: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 16, alignItems: "start" },
  alert: { borderRadius: 14, padding: "12px 14px", fontSize: 13, fontWeight: 600, marginBottom: 16, lineHeight: 1.5 },
  alertRed: { background: "var(--danger-soft)", color: "var(--danger)" },
  alertOk: { background: "var(--mint)", color: "var(--primary-dark)" },
  empty: { color: "var(--text-secondary)", fontSize: 13, padding: "10px 0" },
  listRow: { display: "flex", justifyContent: "space-between", gap: 12, padding: "9px 0", borderBottom: "1px solid var(--border)", fontSize: 14 },
  footer: { marginTop: 16, color: "var(--text-secondary)", fontSize: 12 },
};
