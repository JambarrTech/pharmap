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
import { Activity, BarChart3, CalendarDays, Megaphone, RefreshCw, ShieldAlert, Users } from "lucide-react";
import { AlertBox, EmptyState, PageHead } from "./admin-ui";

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

export default function AdminStatsScreen() {
  const [data, setData] = useState<Stats | null>(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      const res = await fetch("/api/admin/stats", { credentials: "include", cache: "no-store" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((body as { error?: string }).error === "unauthorized" ? "Connexion admin requise." : "Impossible de charger les statistiques.");
      setData(body as Stats);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Erreur");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const activity = (data?.events7 ?? []).map((r) => ({ ...r, name: label(r.type) }));
  const daily = (data?.daily ?? []).map((d) => ({ ...d, label: d.day.slice(5) }));

  const stats = data ? [
    { label: "Lieux publiés", value: String(data.places), sub: `${data.pharmacies} pharmacies`, icon: Activity, tone: "green" },
    { label: "Garde aujourd’hui", value: data.todayGarde ?? "—", small: Boolean(data.todayGarde), sub: data.todayGarde ? "Assurée" : "Aucune garde définie", icon: CalendarDays, tone: "blue" },
    { label: "Jours sans garde", value: String(data.missingDays), sub: "sur les 7 prochains jours", icon: ShieldAlert, tone: "amber" },
    { label: "Demandes en attente", value: String(data.pendingRequests), sub: "à valider", icon: Users, tone: "violet" },
    { label: "Annonces actives", value: String(data.announcements), sub: "dans le carrousel", icon: Megaphone, tone: "green" },
  ] as const : [];

  return (
    <>
      <PageHead
        title="Statistiques"
        subtitle="Activité anonyme sur 7 et 30 jours, requêtes et couverture des gardes."
        actions={
          <button type="button" className="adm-btn" onClick={() => void load()} disabled={loading}>
            <RefreshCw size={16} aria-hidden="true" />
            <span>{loading ? "Chargement…" : "Actualiser"}</span>
          </button>
        }
      />

      {err && <AlertBox tone="no">{err}</AlertBox>}

      {data && (
        <>
          <section className="adm-grid adm-grid-4" style={{ marginBottom: 18 }} aria-label="Indicateurs">
            {stats.map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.label} className="adm-stat">
                  <div className="adm-stat-top"><span className={"adm-stat-icon " + s.tone}><Icon size={20} aria-hidden="true" /></span></div>
                  <div className="adm-stat-label">{s.label}</div>
                  <div className={"adm-stat-value" + ("small" in s && s.small ? " small" : "")}>{s.value}</div>
                  <div className="adm-stat-sub">{s.sub}</div>
                </div>
              );
            })}
          </section>

          <AlertBox tone={data.missingDays ? "no" : "ok"}>
            {data.missingDays
              ? `Attention : ${data.missingDays} jour(s) sans garde sur les 7 prochains jours.`
              : "Les 7 prochains jours sont couverts."}{" "}
            Dernière publication : {data.lastPublication ? new Date(data.lastPublication).toLocaleString("fr-FR") : "aucune"}.
          </AlertBox>

          <div className="adm-grid adm-grid-2" style={{ alignItems: "start" }}>
            <section className="adm-card">
              <div className="adm-card-head">
                <h2 className="adm-card-title"><BarChart3 size={18} aria-hidden="true" /> Activité sur 7 jours</h2>
              </div>
              {activity.length ? (
                <div style={{ width: "100%", height: 280 }}>
                  <ResponsiveContainer>
                    <BarChart data={activity} margin={{ top: 8, right: 8, left: -18, bottom: 8 }}>
                      <CartesianGrid stroke="#E2EAE7" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748B" }} interval={0} angle={-18} textAnchor="end" height={54} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748B" }} />
                      <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E2EAE7", fontFamily: "inherit", fontSize: 12 }} />
                      <Bar dataKey="count" name="Évènements" fill="#087F5B" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : <EmptyState title="Aucun évènement sur 7 jours" />}
            </section>

            <section className="adm-card">
              <div className="adm-card-head">
                <h2 className="adm-card-title"><Activity size={18} aria-hidden="true" /> Volume quotidien sur 30 jours</h2>
              </div>
              {daily.length ? (
                <div style={{ width: "100%", height: 280 }}>
                  <ResponsiveContainer>
                    <LineChart data={daily} margin={{ top: 8, right: 8, left: -18, bottom: 8 }}>
                      <CartesianGrid stroke="#E2EAE7" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748B" }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748B" }} />
                      <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E2EAE7", fontFamily: "inherit", fontSize: 12 }} />
                      <Line type="monotone" dataKey="count" name="Évènements" stroke="#064E3B" strokeWidth={3} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : <EmptyState title="Aucun évènement sur 30 jours" />}
            </section>

            <section className="adm-card">
              <div className="adm-card-head">
                <h2 className="adm-card-title">Lieux les plus consultés</h2>
              </div>
              {data.topPlaces.length ? (
                <div style={{ width: "100%", height: 260 }}>
                  <ResponsiveContainer>
                    <BarChart data={data.topPlaces} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
                      <CartesianGrid stroke="#E2EAE7" horizontal={false} />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "#64748B" }} />
                      <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 11, fill: "#64748B" }} />
                      <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E2EAE7", fontFamily: "inherit", fontSize: 12 }} />
                      <Bar dataKey="count" name="Clics" fill="#0D956B" radius={[0, 8, 8, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : <EmptyState title="Aucun clic Appeler/Itinéraire enregistré" />}
            </section>

            <section className="adm-card">
              <div className="adm-card-head"><h2 className="adm-card-title">Recherches</h2></div>
              <div className="adm-nav-label" style={{ color: "var(--adm-muted)", padding: 0 }}>Les plus fréquentes</div>
              {data.topSearches.length ? (
                <div className="adm-list">
                  {data.topSearches.map((r) => <div key={r.query} className="adm-list-item"><span className="adm-item-title">{r.query}</span><span className="adm-badge ok plain">{r.count}</span></div>)}
                </div>
              ) : <EmptyState title="Aucune recherche enregistrée" />}

              <div className="adm-nav-label" style={{ color: "var(--adm-muted)", padding: 0, marginTop: 20 }}>Sans résultat</div>
              {data.noResult.length ? (
                <div className="adm-list">
                  {data.noResult.map((r) => <div key={r.query} className="adm-list-item"><span className="adm-item-title" style={{ color: "var(--adm-danger)" }}>{r.query}</span><span className="adm-badge no plain">{r.count}</span></div>)}
                </div>
              ) : <EmptyState title="Aucune recherche sans résultat" />}
            </section>
          </div>

          <p className="adm-subtitle" style={{ marginTop: 18 }}>
            {data.awaQuestions} question(s) Awa · {data.auditCount} entrée(s) d’audit · généré le {new Date(data.generatedAt).toLocaleString("fr-FR")}
          </p>
        </>
      )}

      {!data && !err && <div className="adm-card"><EmptyState title="Chargement des statistiques…" /></div>}
    </>
  );
}
