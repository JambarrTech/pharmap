"use client";

import { useCallback, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import type { Announcement, IndexedPlace, Kind } from "@/lib/types";
import { KL } from "@/lib/data";

type Tab = "vue" | "gardes" | "lieux" | "annonces";
type GardeRow = { date: string; placeId: number | null; placeName: string | null };

const emptyPlace = {
  name: "",
  kind: "ph" as Kind,
  district: "",
  phone: "",
  mapX: 50,
  mapY: 50,
  distanceM: 500,
  services: "",
  openHour: 8 as number | null,
  closeHour: 20 as number | null,
  alwaysOpen: false,
  lat: null as number | null,
  lng: null as number | null,
  active: true,
};

const emptyAnnouncement = {
  placeId: 0,
  tag: "",
  title: "",
  detail: "",
  color1: "#18B07A",
  color2: "#0B7A53",
  icon: "shield" as Announcement["icon"],
  active: true,
};

function dayLabel(iso: string) {
  return new Date(iso + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
}
function todayIso() {
  return new Date().toLocaleDateString("fr-CA");
}

export default function AdminPage() {
  const [places, setPlaces] = useState<IndexedPlace[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [gardes, setGardes] = useState<GardeRow[]>([]);
  const [tab, setTab] = useState<Tab>("vue");
  const [pw, setPw] = useState("");
  const [authed, setAuthed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyPlace);
  const [editingA, setEditingA] = useState<number | null>(null);
  const [aForm, setAForm] = useState(emptyAnnouncement);
  const [q, setQ] = useState("");

  const pharmacies = useMemo(() => places.filter((p) => p.k === "ph" && p.active !== false), [places]);
  const activePlaces = useMemo(() => places.filter((p) => p.active !== false), [places]);
  const activeAnnouncements = useMemo(() => announcements.filter((a) => a.active !== false), [announcements]);
  const filteredPlaces = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return places;
    return places.filter((p) => (p.n + " " + p.q + " " + KL[p.k]).toLowerCase().includes(s));
  }, [places, q]);

  const authHeaders = () => ({ "Content-Type": "application/json", "x-admin-password": pw });
  const notify = (m: string) => { setMsg(m); setErr(""); window.setTimeout(() => setMsg(""), 2800); };
  const fail = (m: string) => { setErr(m); setMsg(""); window.setTimeout(() => setErr(""), 3500); };

  const load = useCallback(async () => {
    const [p, a, g] = await Promise.all([
      fetch("/api/places?all=1", { cache: "no-store" }).then((r) => r.json()).catch(() => ({ places: [] })),
      fetch("/api/announcements?all=1", { cache: "no-store" }).then((r) => r.json()).catch(() => ({ announcements: [] })),
      fetch("/api/gardes", { cache: "no-store" }).then((r) => r.json()).catch(() => ({ gardes: [] })),
    ]);
    setPlaces((p.places as IndexedPlace[]) ?? []);
    setAnnouncements((a.announcements as Announcement[]) ?? []);
    setGardes((g.gardes as GardeRow[]) ?? []);
  }, []);

  useEffect(() => { setPw(localStorage.getItem("pharmap_admin_pw") || ""); }, []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { if (!aForm.placeId && places[0]) setAForm((f) => ({ ...f, placeId: places[0].i })); }, [places, aForm.placeId]);

  async function api(path: string, init?: RequestInit) {
    const res = await fetch(path, { ...init, headers: { ...authHeaders(), ...(init?.headers as object) } });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as { error?: string }).error === "unauthorized" ? "Mot de passe admin incorrect" : ((data as { error?: string }).error || "Erreur"));
    return data;
  }

  const savePw = async () => {
    localStorage.setItem("pharmap_admin_pw", pw);
    try {
      await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) }).then(async (r) => {
        if (!r.ok) throw new Error("Mot de passe incorrect");
      });
      setAuthed(true);
      notify("Connecté");
      await load();
    } catch (e) {
      setAuthed(false);
      fail(e instanceof Error ? e.message : "Erreur");
    }
  };

  const saveGarde = async (dayIndex: number, placeId: number) => {
    setBusy(true);
    try {
      await api("/api/gardes", { method: "PUT", body: JSON.stringify({ dayIndex, placeId }) });
      await load();
      notify("Garde enregistrée");
    } catch (e) { fail(e instanceof Error ? e.message : "Erreur"); } finally { setBusy(false); }
  };

  const startEdit = (p: IndexedPlace) => {
    setEditingId(p.i);
    setForm({ name: p.n, kind: p.k, district: p.q, phone: p.t, mapX: p.x, mapY: p.y, distanceM: p.distanceM ?? 500, services: p.s, openHour: p.o, closeHour: p.c, alwaysOpen: p.a, lat: p.lat, lng: p.lng, active: p.active !== false });
    setTab("lieux");
  };
  const resetPlace = () => { setEditingId(null); setForm(emptyPlace); };
  const savePlace = async () => {
    if (!form.name.trim() || !form.district.trim() || !form.phone.trim()) return fail("Nom, quartier et téléphone requis");
    setBusy(true);
    try {
      await api(editingId ? `/api/places/${editingId}` : "/api/places", { method: editingId ? "PATCH" : "POST", body: JSON.stringify(form) });
      notify(editingId ? "Lieu mis à jour" : "Lieu ajouté");
      resetPlace();
      await load();
    } catch (e) { fail(e instanceof Error ? e.message : "Erreur"); } finally { setBusy(false); }
  };
  const togglePlace = async (p: IndexedPlace) => {
    setBusy(true);
    try { await api(`/api/places/${p.i}`, { method: "PATCH", body: JSON.stringify({ active: p.active === false }) }); await load(); notify(p.active === false ? "Lieu réactivé" : "Lieu désactivé"); }
    catch (e) { fail(e instanceof Error ? e.message : "Erreur"); } finally { setBusy(false); }
  };

  const startEditA = (a: Announcement) => {
    setEditingA(a.id);
    setAForm({ placeId: a.i, tag: a.tag, title: a.t, detail: a.x, color1: a.c1, color2: a.c2, icon: a.icon, active: a.active !== false });
    setTab("annonces");
  };
  const resetA = () => { setEditingA(null); setAForm({ ...emptyAnnouncement, placeId: places[0]?.i ?? 0 }); };
  const saveAnnouncement = async () => {
    if (!aForm.placeId || !aForm.tag.trim() || !aForm.title.trim()) return fail("Lieu, tag et titre requis");
    setBusy(true);
    try {
      await api(editingA ? `/api/announcements/${editingA}` : "/api/announcements", { method: editingA ? "PATCH" : "POST", body: JSON.stringify(aForm) });
      notify(editingA ? "Annonce mise à jour" : "Annonce ajoutée");
      resetA();
      await load();
    } catch (e) { fail(e instanceof Error ? e.message : "Erreur"); } finally { setBusy(false); }
  };
  const toggleA = async (a: Announcement) => {
    setBusy(true);
    try { await api(`/api/announcements/${a.id}`, { method: "PATCH", body: JSON.stringify({ active: a.active === false }) }); await load(); notify(a.active === false ? "Annonce réactivée" : "Annonce désactivée"); }
    catch (e) { fail(e instanceof Error ? e.message : "Erreur"); } finally { setBusy(false); }
  };

  const today = todayIso();
  const todayGarde = gardes.find((g) => g.date === today);
  const stats = [
    { label: "Lieux actifs", value: activePlaces.length, sub: `${places.length} au total` },
    { label: "Pharmacies actives", value: pharmacies.length, sub: "disponibles pour la garde" },
    { label: "Annonces actives", value: activeAnnouncements.length, sub: `${announcements.length} au total` },
    { label: "Garde du jour", value: todayGarde?.placeName ? "OK" : "—", sub: todayGarde?.placeName ?? "Non définie" },
  ];

  return (
    <main style={S.page}>
      <div style={S.wrap}>
        <div style={S.top}>
          <div>
            <p style={S.kicker}>PHARMAP</p>
            <h1 style={S.h1}>Tableau de bord admin</h1>
            <p style={S.sub}>Gestion complète des gardes, lieux, annonces et accès.</p>
          </div>
          <button type="button" style={S.btnS} onClick={() => void load()}>Actualiser</button>
        </div>

        <div style={S.card}>
          <div style={{ display: "flex", gap: 10, alignItems: "end", flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: 220 }}>
              <label htmlFor="pw" style={S.label}>Mot de passe admin</label>
              <input id="pw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Mot de passe" style={S.input} />
            </div>
            <button type="button" onClick={savePw} style={S.btnP}>Se connecter</button>
            <div style={{ ...S.pill, background: authed ? "#DDF3E8" : "#F3F6F4", color: authed ? "#0A5A3D" : "#5B6B63" }}>{authed ? "Connecté" : "Non connecté"}</div>
          </div>
          <p style={{ margin: "10px 0 0", fontSize: 12, color: "#5B6B63" }}>Le mot de passe est vérifié via <code>ADMIN_PASSWORD</code>. Les actions d’écriture l’utilisent.</p>
        </div>

        <div style={S.tabs}>
          {([["vue", "Vue d’ensemble"], ["gardes", "Gardes"], ["lieux", "Lieux"], ["annonces", "Annonces"]] as [Tab, string][]).map(([t, label]) => (
            <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} style={{ ...S.tab, ...(tab === t ? S.tabOn : null) }}>{label}</button>
          ))}
        </div>

        {tab === "vue" && (
          <>
            <div style={S.stats}>
              {stats.map((s) => (
                <div key={s.label} style={S.stat}>
                  <div style={S.statLabel}>{s.label}</div>
                  <div style={S.statValue}>{s.value}</div>
                  <div style={S.statSub}>{s.sub}</div>
                </div>
              ))}
            </div>
            <div style={S.grid2}>
              <div style={S.card}>
                <h2 style={S.h2}>Gardes des 7 prochains jours</h2>
                <div style={{ display: "grid", gap: 8 }}>
                  {gardes.map((g, i) => (
                    <div key={g.date} style={S.row}>
                      <div style={{ minWidth: 0 }}>
                        <div style={S.rowTitle}>{dayLabel(g.date)}{i === 0 ? " (aujourd’hui)" : ""}</div>
                        <div style={S.rowSub}>{g.placeName ?? "Aucune garde définie"}</div>
                      </div>
                      <span style={{ ...S.pill, background: g.placeName ? "#DDF3E8" : "#FDEBE7", color: g.placeName ? "#0A5A3D" : "#A02614" }}>{g.placeName ? "Définie" : "Manquante"}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div style={S.card}>
                <h2 style={S.h2}>Accès rapide</h2>
                <div style={{ display: "grid", gap: 10 }}>
                  <Action onClick={() => setTab("gardes")} title="Planifier les gardes" desc="Assigner une pharmacie à chaque jour." />
                  <Action onClick={() => { resetPlace(); setTab("lieux"); }} title="Ajouter un lieu" desc="Pharmacie, centre de santé ou hôpital." />
                  <Action onClick={() => { resetA(); setTab("annonces"); }} title="Publier une annonce" desc="Vaccination, dépistage, don du sang…" />
                </div>
              </div>
            </div>
          </>
        )}

        {tab === "gardes" && (
          <div style={S.card}>
            <h2 style={S.h2}>Planning des gardes</h2>
            <p style={S.help}>Choisis la pharmacie de garde pour chaque jour. Les changements sont enregistrés immédiatement.</p>
            <div style={{ display: "grid", gap: 10 }}>
              {gardes.map((g, i) => (
                <div key={g.date} style={S.gardeRow}>
                  <div style={{ minWidth: 0 }}>
                    <div style={S.rowTitle}>{dayLabel(g.date)}{i === 0 ? " (aujourd’hui)" : ""}</div>
                    <div style={S.rowSub}>{g.date}</div>
                  </div>
                  <select
                    value={g.placeId ?? ""}
                    onChange={(e) => { if (e.target.value) void saveGarde(i, Number(e.target.value)); }}
                    style={{ ...S.input, maxWidth: 360 }}
                    disabled={busy || pharmacies.length === 0}
                  >
                    <option value="">— Choisir une pharmacie —</option>
                    {pharmacies.map((p) => <option key={p.i} value={p.i}>{p.n}</option>)}
                  </select>
                </div>
              ))}
            </div>
            {pharmacies.length === 0 && <p style={{ marginTop: 12, color: "#A02614", fontSize: 13, fontWeight: 600 }}>Aucune pharmacie active. Ajoute d’abord une pharmacie dans l’onglet Lieux.</p>}
          </div>
        )}

        {tab === "lieux" && (
          <div style={S.grid2}>
            <div style={S.card}>
              <h2 style={S.h2}>{editingId ? "Modifier le lieu" : "Ajouter un lieu"}</h2>
              <Field label="Nom"><input style={S.input} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Pharmacie du Centre" /></Field>
              <div style={S.grid2in}>
                <Field label="Type">
                  <select style={S.input} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as Kind })}>
                    <option value="ph">Pharmacie</option><option value="cs">Centre de santé</option><option value="ho">Hôpital</option>
                  </select>
                </Field>
                <Field label="Quartier"><input style={S.input} value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} placeholder="Centre-ville" /></Field>
              </div>
              <div style={S.grid2in}>
                <Field label="Téléphone"><input style={S.input} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="77 000 00 00" /></Field>
                <Field label="Distance par défaut (m)"><input style={S.input} type="number" value={form.distanceM} onChange={(e) => setForm({ ...form, distanceM: +e.target.value })} /></Field>
              </div>
              <Field label="Services"><input style={S.input} value={form.services} onChange={(e) => setForm({ ...form, services: e.target.value })} placeholder="Médicaments, conseils, tests rapides" /></Field>
              <div style={S.grid2in}>
                <Field label="Latitude"><input style={S.input} type="number" step="any" value={form.lat ?? ""} onChange={(e) => setForm({ ...form, lat: e.target.value === "" ? null : +e.target.value })} placeholder="14.9498" /></Field>
                <Field label="Longitude"><input style={S.input} type="number" step="any" value={form.lng ?? ""} onChange={(e) => setForm({ ...form, lng: e.target.value === "" ? null : +e.target.value })} placeholder="-16.8175" /></Field>
              </div>
              <div style={S.grid2in}>
                <Field label="Position carte X (%)"><input style={S.input} type="number" value={form.mapX} onChange={(e) => setForm({ ...form, mapX: +e.target.value })} /></Field>
                <Field label="Position carte Y (%)"><input style={S.input} type="number" value={form.mapY} onChange={(e) => setForm({ ...form, mapY: +e.target.value })} /></Field>
              </div>
              <label style={S.check}><input type="checkbox" checked={form.alwaysOpen} onChange={(e) => setForm({ ...form, alwaysOpen: e.target.checked })} /> Ouvert 24h/24</label>
              {!form.alwaysOpen && (
                <div style={S.grid2in}>
                  <Field label="Ouverture (h)"><input style={S.input} type="number" min={0} max={23} value={form.openHour ?? 8} onChange={(e) => setForm({ ...form, openHour: +e.target.value })} /></Field>
                  <Field label="Fermeture (h)"><input style={S.input} type="number" min={0} max={24} value={form.closeHour ?? 20} onChange={(e) => setForm({ ...form, closeHour: +e.target.value })} /></Field>
                </div>
              )}
              <label style={S.check}><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Lieu actif (visible dans l’app)</label>
              <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
                <button type="button" style={{ ...S.btnP, opacity: busy ? 0.6 : 1 }} onClick={savePlace} disabled={busy}>{busy ? "..." : (editingId ? "Mettre à jour" : "Ajouter le lieu")}</button>
                {editingId && <button type="button" style={S.btnS} onClick={resetPlace}>Annuler</button>}
              </div>
            </div>

            <div style={S.card}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center", marginBottom: 10, flexWrap: "wrap" }}>
                <h2 style={{ ...S.h2, margin: 0 }}>Lieux ({places.length})</h2>
                <input style={{ ...S.input, maxWidth: 260 }} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un lieu…" />
              </div>
              <div style={{ display: "grid", gap: 10 }}>
                {filteredPlaces.map((p) => (
                  <div key={p.i} style={S.row}>
                    <div style={{ minWidth: 0 }}>
                      <div style={S.rowTitle}>{p.n} <span style={{ ...S.pill, marginLeft: 6, background: p.active === false ? "#FDEBE7" : "#DDF3E8", color: p.active === false ? "#A02614" : "#0A5A3D" }}>{p.active === false ? "Inactif" : "Actif"}</span></div>
                      <div style={S.rowSub}>{KL[p.k]} · {p.q} · {p.t}</div>
                    </div>
                    <div style={{ display: "flex", gap: 6, flex: "none", flexWrap: "wrap" }}>
                      <button type="button" style={S.btnS} onClick={() => startEdit(p)}>Éditer</button>
                      <button type="button" style={S.btnS} onClick={() => void togglePlace(p)}>{p.active === false ? "Activer" : "Désactiver"}</button>
                    </div>
                  </div>
                ))}
                {!filteredPlaces.length && <div style={S.empty}>Aucun lieu.</div>}
              </div>
            </div>
          </div>
        )}

        {tab === "annonces" && (
          <div style={S.grid2}>
            <div style={S.card}>
              <h2 style={S.h2}>{editingA ? "Modifier l’annonce" : "Nouvelle annonce"}</h2>
              <Field label="Lieu">
                <select style={S.input} value={aForm.placeId} onChange={(e) => setAForm({ ...aForm, placeId: +e.target.value })}>
                  <option value={0}>— Choisir un lieu —</option>
                  {places.map((p) => <option key={p.i} value={p.i}>{p.n}</option>)}
                </select>
              </Field>
              <div style={S.grid2in}>
                <Field label="Tag"><input style={S.input} value={aForm.tag} onChange={(e) => setAForm({ ...aForm, tag: e.target.value })} placeholder="Vaccination" /></Field>
                <Field label="Icône">
                  <select style={S.input} value={aForm.icon} onChange={(e) => setAForm({ ...aForm, icon: e.target.value as Announcement["icon"] })}>
                    <option value="shield">Bouclier</option><option value="flask">Flacon</option><option value="drop">Goutte</option>
                  </select>
                </Field>
              </div>
              <Field label="Titre"><input style={S.input} value={aForm.title} onChange={(e) => setAForm({ ...aForm, title: e.target.value })} placeholder="Vaccination gratuite des enfants" /></Field>
              <Field label="Détail"><input style={S.input} value={aForm.detail} onChange={(e) => setAForm({ ...aForm, detail: e.target.value })} placeholder="Chaque mercredi, de 8h à 12h." /></Field>
              <div style={S.grid2in}>
                <Field label="Couleur 1"><input style={S.input} type="color" value={aForm.color1} onChange={(e) => setAForm({ ...aForm, color1: e.target.value })} /></Field>
                <Field label="Couleur 2"><input style={S.input} type="color" value={aForm.color2} onChange={(e) => setAForm({ ...aForm, color2: e.target.value })} /></Field>
              </div>
              <label style={S.check}><input type="checkbox" checked={aForm.active} onChange={(e) => setAForm({ ...aForm, active: e.target.checked })} /> Annonce active</label>
              <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
                <button type="button" style={{ ...S.btnP, opacity: busy ? 0.6 : 1 }} onClick={saveAnnouncement} disabled={busy}>{busy ? "..." : (editingA ? "Mettre à jour" : "Publier l'annonce")}</button>
                {editingA && <button type="button" style={S.btnS} onClick={resetA}>Annuler</button>}
              </div>
            </div>

            <div style={S.card}>
              <h2 style={S.h2}>Annonces ({announcements.length})</h2>
              <div style={{ display: "grid", gap: 10 }}>
                {announcements.map((a) => {
                  const pl = places.find((p) => p.i === a.i);
                  return (
                    <div key={a.id} style={S.row}>
                      <div style={{ minWidth: 0 }}>
                        <div style={S.rowTitle}>{a.t} <span style={{ ...S.pill, marginLeft: 6, background: a.active === false ? "#FDEBE7" : "#DDF3E8", color: a.active === false ? "#A02614" : "#0A5A3D" }}>{a.active === false ? "Inactive" : "Active"}</span></div>
                        <div style={S.rowSub}>{a.tag} · {pl?.n ?? "Lieu inconnu"}</div>
                      </div>
                      <div style={{ display: "flex", gap: 6, flex: "none", flexWrap: "wrap" }}>
                        <button type="button" style={S.btnS} onClick={() => startEditA(a)}>Éditer</button>
                        <button type="button" style={S.btnS} onClick={() => void toggleA(a)}>{a.active === false ? "Activer" : "Désactiver"}</button>
                      </div>
                    </div>
                  );
                })}
                {!announcements.length && <div style={S.empty}>Aucune annonce.</div>}
              </div>
            </div>
          </div>
        )}

        {(msg || err) && <div role="status" style={{ ...S.toast, background: err ? "#B82E1B" : "#0A4D3A" }}>{err || msg}</div>}
      </div>
    </main>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <div style={{ marginBottom: 10 }}><label style={S.label}>{label}</label>{children}</div>;
}
function Action({ title, desc, onClick }: { title: string; desc: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} style={S.action}>
      <div style={{ fontWeight: 800, fontSize: 14, color: "#0D1F18" }}>{title}</div>
      <div style={{ fontSize: 13, color: "#5B6B63", marginTop: 2 }}>{desc}</div>
    </button>
  );
}

const S: Record<string, CSSProperties> = {
  page: { minHeight: "100vh", background: "#F5F8F6", color: "#0D1F18", fontFamily: "Manrope, sans-serif", padding: "24px 16px 70px" },
  wrap: { maxWidth: 1180, margin: "0 auto" },
  top: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, marginBottom: 18, flexWrap: "wrap" },
  kicker: { margin: 0, fontSize: 12, fontWeight: 800, color: "#0B7A53", letterSpacing: 1.2 },
  h1: { margin: "6px 0 4px", fontSize: 32, fontWeight: 800, letterSpacing: "-1px", lineHeight: 1.1 },
  sub: { margin: 0, color: "#5B6B63", fontSize: 14 },
  h2: { margin: "0 0 14px", fontSize: 18, fontWeight: 800, letterSpacing: "-.3px" },
  help: { margin: "-4px 0 14px", color: "#5B6B63", fontSize: 13, lineHeight: 1.5 },
  card: { background: "#fff", border: "1px solid #E4ECE8", borderRadius: 22, padding: 18, boxShadow: "0 3px 0 #D3E0D9,0 10px 14px -8px rgba(10,77,58,.12)" },
  tabs: { display: "flex", gap: 8, margin: "16px 0", flexWrap: "wrap" },
  tab: { height: 44, padding: "0 16px", borderRadius: 14, border: "1px solid #E4ECE8", background: "#fff", color: "#0D1F18", fontWeight: 700, font: "inherit", cursor: "pointer" },
  tabOn: { background: "#0A4D3A", color: "#fff", borderColor: "#0A4D3A" },
  stats: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, marginBottom: 16 },
  stat: { background: "#fff", border: "1px solid #E4ECE8", borderRadius: 20, padding: 18, boxShadow: "0 3px 0 #D3E0D9,0 10px 14px -8px rgba(10,77,58,.12)" },
  statLabel: { fontSize: 13, fontWeight: 700, color: "#5B6B63" },
  statValue: { fontSize: 30, fontWeight: 800, color: "#0D1F18", marginTop: 8, lineHeight: 1.1, wordBreak: "break-word" },
  statSub: { fontSize: 13, color: "#5B6B63", marginTop: 6, lineHeight: 1.4 },
  grid2: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16, alignItems: "start" },
  grid2in: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 },
  label: { display: "block", fontSize: 13, fontWeight: 700, color: "#5B6B63", marginBottom: 6 },
  input: { width: "100%", minWidth: 0, padding: "11px 12px", border: "1px solid #E4ECE8", borderRadius: 12, font: "inherit", fontSize: 14, color: "#0D1F18", background: "#fff", boxSizing: "border-box" },
  btnP: { height: 48, borderRadius: 14, border: 0, background: "#0B7A53", color: "#fff", fontWeight: 800, padding: "0 18px", cursor: "pointer", font: "inherit", fontSize: 14 },
  btnS: { height: 44, borderRadius: 12, border: "1px solid #E4ECE8", background: "#fff", color: "#0A4D3A", fontWeight: 700, padding: "0 14px", cursor: "pointer", font: "inherit", fontSize: 14 },
  pill: { display: "inline-flex", alignItems: "center", padding: "5px 10px", borderRadius: 999, fontSize: 12, fontWeight: 700, whiteSpace: "nowrap" },
  row: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "12px 0", borderBottom: "1px solid #E4ECE8", flexWrap: "wrap" },
  gardeRow: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "12px 0", borderBottom: "1px solid #E4ECE8", flexWrap: "wrap" },
  rowTitle: { fontWeight: 700, fontSize: 14, color: "#0D1F18", lineHeight: 1.35 },
  rowSub: { fontSize: 13, color: "#5B6B63", marginTop: 3, lineHeight: 1.4 },
  action: { display: "block", width: "100%", textAlign: "left", padding: "14px 14px", borderRadius: 16, border: "1px solid #E4ECE8", background: "#F9FCFA", cursor: "pointer", font: "inherit" },
  check: { display: "flex", alignItems: "center", gap: 10, fontSize: 14, fontWeight: 600, margin: "8px 0", color: "#0D1F18" },
  empty: { color: "#5B6B63", fontSize: 13 },
  toast: { position: "fixed", left: "50%", bottom: 24, transform: "translateX(-50%)", color: "#fff", padding: "12px 18px", borderRadius: 14, fontWeight: 700, fontSize: 14, boxShadow: "0 10px 24px rgba(10,77,58,.25)", zIndex: 50, maxWidth: "calc(100vw - 32px)", textAlign: "center" },
};
