"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Announcement, IndexedPlace, Kind } from "@/lib/types";
import { KL } from "@/lib/data";

type Tab = "gardes" | "lieux" | "annonces";
type Bootstrap = { places: IndexedPlace[]; announcements: Announcement[]; gardes: (number | null)[] };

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
};

function dayLabel(i: number) {
  const d = new Date();
  d.setDate(d.getDate() + i);
  return d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
}

export default function AdminPage() {
  const [boot, setBoot] = useState<Bootstrap>({ places: [], announcements: [], gardes: [] });
  const [tab, setTab] = useState<Tab>("gardes");
  const [pw, setPw] = useState("");
  const [authed, setAuthed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const [day, setDay] = useState("0");
  const [pharmacy, setPharmacy] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyPlace);
  const [aForm, setAForm] = useState({ placeId: 0, tag: "", title: "", detail: "", color1: "#18B07A", color2: "#0B7A53", icon: "shield" as Announcement["icon"] });

  const pharmacies = useMemo(() => boot.places.filter((p) => p.k === "ph"), [boot.places]);
  const authHeaders = () => ({ "Content-Type": "application/json", "x-admin-password": pw });
  const notify = (m: string) => { setMsg(m); window.setTimeout(() => setMsg(""), 2600); };

  const load = useCallback(async () => {
    const r = await fetch("/api/bootstrap", { cache: "no-store" });
    if (r.ok) setBoot((await r.json()) as Bootstrap);
  }, []);

  useEffect(() => { setPw(localStorage.getItem("pharmap_admin_pw") || ""); }, []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { if (!pharmacy && pharmacies[0]) setPharmacy(String(pharmacies[0].i)); }, [pharmacies, pharmacy]);
  useEffect(() => { if (!aForm.placeId && boot.places[0]) setAForm((f) => ({ ...f, placeId: boot.places[0].i })); }, [boot.places, aForm.placeId]);

  const savePw = async () => {
    localStorage.setItem("pharmap_admin_pw", pw);
    const res = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) });
    const ok = res.ok;
    setAuthed(ok);
    notify(ok ? "Connecté" : "Mot de passe incorrect");
  };

  const onSaveGarde = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/gardes", { method: "PUT", headers: authHeaders(), body: JSON.stringify({ dayIndex: +day, placeId: +pharmacy }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { notify(data.error === "unauthorized" ? "Mot de passe admin incorrect" : "Erreur lors de l'enregistrement"); return; }
      await load();
      const name = boot.places.find((p) => p.i === +pharmacy)?.n ?? "Pharmacie";
      notify("Garde enregistrée : " + name);
    } finally { setBusy(false); }
  };

  const startEdit = (p: IndexedPlace) => {
    setEditingId(p.i);
    setForm({ name: p.n, kind: p.k, district: p.q, phone: p.t, mapX: p.x, mapY: p.y, distanceM: Math.round((parseFloat(p.d.replace(",", ".")) || 0) * (/km/.test(p.d) ? 1000 : 1)), services: p.s, openHour: p.o, closeHour: p.c, alwaysOpen: p.a, lat: p.lat, lng: p.lng });
    setTab("lieux");
  };
  const resetPlace = () => { setEditingId(null); setForm(emptyPlace); };

  const savePlace = async () => {
    setBusy(true);
    try {
      const res = await fetch(editingId ? `/api/places/${editingId}` : "/api/places", { method: editingId ? "PATCH" : "POST", headers: authHeaders(), body: JSON.stringify(form) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { notify(data.error === "unauthorized" ? "Mot de passe admin incorrect" : "Erreur lors de l'enregistrement"); return; }
      notify(editingId ? "Lieu mis à jour" : "Lieu ajouté");
      resetPlace();
      await load();
    } finally { setBusy(false); }
  };

  const deletePlace = async (id: number) => {
    if (!confirm("Désactiver ce lieu ?")) return;
    const res = await fetch(`/api/places/${id}`, { method: "DELETE", headers: authHeaders() });
    notify(res.ok ? "Lieu désactivé" : "Erreur");
    if (res.ok) await load();
  };

  const addAnnouncement = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/announcements", { method: "POST", headers: authHeaders(), body: JSON.stringify(aForm) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { notify(data.error === "unauthorized" ? "Mot de passe admin incorrect" : "Erreur"); return; }
      notify("Annonce ajoutée");
      setAForm((f) => ({ ...f, tag: "", title: "", detail: "" }));
      await load();
    } finally { setBusy(false); }
  };

  const deleteAnnouncement = async (id: number) => {
    if (!confirm("Supprimer cette annonce ?")) return;
    const res = await fetch(`/api/announcements/${id}`, { method: "DELETE", headers: authHeaders() });
    notify(res.ok ? "Annonce supprimée" : "Erreur");
    if (res.ok) await load();
  };

  const input: React.CSSProperties = { padding: "10px 12px", border: "1px solid #E4ECE8", borderRadius: 10, font: "inherit", width: "100%", boxSizing: "border-box", background: "#fff" };
  const card: React.CSSProperties = { background: "#fff", border: "1px solid #E4ECE8", borderRadius: 20, padding: 16, boxShadow: "0 3px 0 #D3E0D9,0 10px 14px -8px rgba(10,77,58,.12)" };
  const btnP: React.CSSProperties = { height: 48, borderRadius: 14, border: 0, background: "#0B7A53", color: "#fff", fontWeight: 700, padding: "0 18px", cursor: "pointer", font: "inherit" };
  const btnS: React.CSSProperties = { height: 44, borderRadius: 12, border: "1px solid #E4ECE8", background: "#fff", color: "#0A4D3A", fontWeight: 700, padding: "0 14px", cursor: "pointer", font: "inherit" };

  return (
    <main style={{ minHeight: "100vh", background: "#F5F8F6", color: "#0D1F18", fontFamily: "Manrope, sans-serif", padding: "24px 16px 60px" }}>
      <div style={{ maxWidth: 760, margin: "0 auto" }}>
        <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: "#0B7A53", letterSpacing: 1 }}>PHARMAP</p>
        <h1 style={{ margin: "6px 0 4px", fontSize: 30, fontWeight: 800, letterSpacing: "-.8px" }}>Tableau de bord admin</h1>
        <p style={{ margin: "0 0 20px", color: "#5B6B63", fontSize: 14 }}>Gestion des gardes, lieux et annonces.</p>

        <div style={{ ...card, marginBottom: 16 }}>
          <label htmlFor="pw" style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#5B6B63", marginBottom: 6 }}>Mot de passe admin</label>
          <div style={{ display: "flex", gap: 8 }}>
            <input id="pw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Mot de passe" style={{ ...input, flex: 1 }} />
            <button type="button" onClick={savePw} style={btnS}>Se connecter</button>
          </div>
          {authed && <p style={{ margin: "10px 0 0", fontSize: 13, fontWeight: 700, color: "#0B7A53" }}>Connecté</p>}
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
          {(["gardes", "lieux", "annonces"] as Tab[]).map((t) => (
            <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)}
              style={{ ...btnS, background: tab === t ? "#0A4D3A" : "#fff", color: tab === t ? "#fff" : "#0D1F18" }}>
              {t[0].toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

        {tab === "gardes" && (
          <div style={card}>
            <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#5B6B63", marginBottom: 6 }}>Pharmacie de garde</label>
            <select value={pharmacy} onChange={(e) => setPharmacy(e.target.value)} style={{ ...input, marginBottom: 12 }}>
              {pharmacies.map((p) => <option key={p.i} value={p.i}>{p.n}</option>)}
            </select>
            <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#5B6B63", marginBottom: 6 }}>Jour</label>
            <select value={day} onChange={(e) => setDay(e.target.value)} style={{ ...input, marginBottom: 14 }}>
              {(boot.gardes.length ? boot.gardes : Array(7).fill(null)).map((_, i) => <option key={i} value={i}>{dayLabel(i)}</option>)}
            </select>
            <button type="button" onClick={onSaveGarde} disabled={busy || !pharmacy} style={{ ...btnP, opacity: busy || !pharmacy ? 0.6 : 1 }}>
              {busy ? "Enregistrement…" : "Enregistrer la garde"}
            </button>
          </div>
        )}

        {tab === "lieux" && (
          <>
            <div style={{ ...card, marginBottom: 16 }}>
              <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 12 }}>{editingId ? "Modifier le lieu" : "Ajouter un lieu"}</div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#5B6B63", marginBottom: 6 }}>Nom</label>
              <input style={{ ...input, marginBottom: 10 }} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#5B6B63", marginBottom: 6 }}>Type</label>
              <select style={{ ...input, marginBottom: 10 }} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as Kind })}>
                <option value="ph">Pharmacie</option><option value="cs">Centre de santé</option><option value="ho">Hôpital</option>
              </select>
              <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#5B6B63", marginBottom: 6 }}>Quartier</label>
              <input style={{ ...input, marginBottom: 10 }} value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} />
              <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#5B6B63", marginBottom: 6 }}>Téléphone</label>
              <input style={{ ...input, marginBottom: 10 }} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#5B6B63", marginBottom: 6 }}>Services</label>
              <input style={{ ...input, marginBottom: 10 }} value={form.services} onChange={(e) => setForm({ ...form, services: e.target.value })} />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 10 }}>
                <div><label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#5B6B63", marginBottom: 6 }}>Latitude</label><input style={input} type="number" step="any" value={form.lat ?? ""} onChange={(e) => setForm({ ...form, lat: e.target.value === "" ? null : +e.target.value })} /></div>
                <div><label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#5B6B63", marginBottom: 6 }}>Longitude</label><input style={input} type="number" step="any" value={form.lng ?? ""} onChange={(e) => setForm({ ...form, lng: e.target.value === "" ? null : +e.target.value })} /></div>
              </div>
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 600, marginBottom: 10 }}>
                <input type="checkbox" checked={form.alwaysOpen} onChange={(e) => setForm({ ...form, alwaysOpen: e.target.checked })} /> Ouvert 24h/24
              </label>
              {!form.alwaysOpen && (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 10 }}>
                  <div><label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#5B6B63", marginBottom: 6 }}>Ouverture (h)</label><input style={input} type="number" value={form.openHour ?? 8} onChange={(e) => setForm({ ...form, openHour: +e.target.value })} /></div>
                  <div><label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#5B6B63", marginBottom: 6 }}>Fermeture (h)</label><input style={input} type="number" value={form.closeHour ?? 20} onChange={(e) => setForm({ ...form, closeHour: +e.target.value })} /></div>
                </div>
              )}
              <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                <button type="button" style={{ ...btnP, opacity: busy ? 0.6 : 1 }} onClick={savePlace} disabled={busy}>{busy ? "..." : (editingId ? "Mettre à jour" : "Ajouter le lieu")}</button>
                {editingId && <button type="button" style={btnS} onClick={resetPlace}>Annuler</button>}
              </div>
            </div>

            <div style={card}>
              <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 10 }}>Lieux ({boot.places.length})</div>
              <div style={{ display: "grid", gap: 10 }}>
                {boot.places.map((p) => (
                  <div key={p.i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "10px 0", borderBottom: "1px solid #E4ECE8" }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{p.n}</div>
                      <div style={{ color: "#5B6B63", fontSize: 13 }}>{KL[p.k]} · {p.q}</div>
                    </div>
                    <div style={{ display: "flex", gap: 6, flex: "none" }}>
                      <button type="button" style={btnS} onClick={() => startEdit(p)}>Éditer</button>
                      <button type="button" style={btnS} onClick={() => deletePlace(p.i)}>Off</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {tab === "annonces" && (
          <>
            <div style={{ ...card, marginBottom: 16 }}>
              <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 12 }}>Nouvelle annonce</div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#5B6B63", marginBottom: 6 }}>Lieu</label>
              <select style={{ ...input, marginBottom: 10 }} value={aForm.placeId} onChange={(e) => setAForm({ ...aForm, placeId: +e.target.value })}>
                {boot.places.map((p) => <option key={p.i} value={p.i}>{p.n}</option>)}
              </select>
              <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#5B6B63", marginBottom: 6 }}>Tag</label>
              <input style={{ ...input, marginBottom: 10 }} value={aForm.tag} onChange={(e) => setAForm({ ...aForm, tag: e.target.value })} placeholder="Vaccination" />
              <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#5B6B63", marginBottom: 6 }}>Titre</label>
              <input style={{ ...input, marginBottom: 10 }} value={aForm.title} onChange={(e) => setAForm({ ...aForm, title: e.target.value })} />
              <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#5B6B63", marginBottom: 6 }}>Détail</label>
              <input style={{ ...input, marginBottom: 10 }} value={aForm.detail} onChange={(e) => setAForm({ ...aForm, detail: e.target.value })} />
              <button type="button" style={{ ...btnP, opacity: busy ? 0.6 : 1, marginTop: 4 }} onClick={addAnnouncement} disabled={busy}>{busy ? "..." : "Publier l'annonce"}</button>
            </div>

            <div style={card}>
              <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 10 }}>Annonces actives ({boot.announcements.length})</div>
              <div style={{ display: "grid", gap: 10 }}>
                {boot.announcements.map((a) => {
                  const pl = boot.places.find((p) => p.i === a.i);
                  return (
                    <div key={a.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "10px 0", borderBottom: "1px solid #E4ECE8" }}>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: 14 }}>{a.t}</div>
                        <div style={{ color: "#5B6B63", fontSize: 13 }}>{a.tag} · {pl?.n ?? ""}</div>
                      </div>
                      <button type="button" style={{ ...btnS, flex: "none" }} onClick={() => deleteAnnouncement(a.id)}>Suppr.</button>
                    </div>
                  );
                })}
                {!boot.announcements.length && <div style={{ color: "#5B6B63", fontSize: 13 }}>Aucune annonce.</div>}
              </div>
            </div>
          </>
        )}

        {msg && <div role="status" style={{ position: "fixed", left: "50%", bottom: 24, transform: "translateX(-50%)", background: "#0A4D3A", color: "#fff", padding: "12px 18px", borderRadius: 14, fontWeight: 700, fontSize: 14, boxShadow: "0 10px 24px rgba(10,77,58,.25)" }}>{msg}</div>}
      </div>
    </main>
  );
}
