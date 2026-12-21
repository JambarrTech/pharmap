"use client";

import { useEffect, useMemo, useState } from "react";
import { useApp } from "../AppContext";
import type { Announcement, IndexedPlace, Kind } from "@/lib/types";
import { KL } from "@/lib/data";

type Tab = "gardes" | "lieux" | "annonces";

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

export default function Admin() {
  const { places, announcements, G, dt, go, saveGarde, refresh, notify } = useApp();
  const [tab, setTab] = useState<Tab>("gardes");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);

  const [day, setDay] = useState("0");
  const pharmacies = useMemo(() => places.filter((p) => p.k === "ph"), [places]);
  const [pharmacy, setPharmacy] = useState("");

  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyPlace);

  const [aForm, setAForm] = useState({ placeId: 0, tag: "", title: "", detail: "", color1: "#18B07A", color2: "#0B7A53", icon: "shield" as Announcement["icon"] });

  useEffect(() => { setPw(localStorage.getItem("pharmap_admin_pw") || ""); }, []);
  useEffect(() => { if (!pharmacy && pharmacies[0]) setPharmacy(String(pharmacies[0].i)); }, [pharmacies, pharmacy]);
  useEffect(() => { if (!aForm.placeId && places[0]) setAForm((f) => ({ ...f, placeId: places[0].i })); }, [places, aForm.placeId]);

  const authHeaders = () => ({ "Content-Type": "application/json", "x-admin-password": pw });
  const input = { padding: "10px 12px", border: "1px solid var(--line)", borderRadius: 10, font: "inherit", width: "100%" } as const;

  const savePw = async () => {
    localStorage.setItem("pharmap_admin_pw", pw);
    const res = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) });
    notify(res.ok ? "Mot de passe enregistré" : "Mot de passe incorrect");
  };

  const onSaveGarde = async () => {
    localStorage.setItem("pharmap_admin_pw", pw);
    setBusy(true);
    try { await saveGarde(+day, +pharmacy); } finally { setBusy(false); }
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
      await refresh();
    } finally { setBusy(false); }
  };

  const deletePlace = async (id: number) => {
    if (!confirm("Désactiver ce lieu ?")) return;
    const res = await fetch(`/api/places/${id}`, { method: "DELETE", headers: authHeaders() });
    notify(res.ok ? "Lieu désactivé" : "Erreur");
    if (res.ok) await refresh();
  };

  const addAnnouncement = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/announcements", { method: "POST", headers: authHeaders(), body: JSON.stringify(aForm) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { notify(data.error === "unauthorized" ? "Mot de passe admin incorrect" : "Erreur"); return; }
      notify("Annonce ajoutée");
      setAForm((f) => ({ ...f, tag: "", title: "", detail: "" }));
      await refresh();
    } finally { setBusy(false); }
  };

  const deleteAnnouncement = async (id: number) => {
    if (!confirm("Supprimer cette annonce ?")) return;
    const res = await fetch(`/api/announcements/${id}`, { method: "DELETE", headers: authHeaders() });
    notify(res.ok ? "Annonce supprimée" : "Erreur");
    if (res.ok) await refresh();
  };

  return (
    <>
      <button type="button" className="back" onClick={() => go("gardes")}>‹ Retour</button>
      <h1>Admin</h1>
      <div className="mu s14" style={{ margin: "4px 0 14px" }}>Gestion en direct (Neon). Données mises à jour en temps réel.</div>

      <div className="group" style={{ marginBottom: 14 }}>
        <label className="lb" htmlFor="pw">Mot de passe admin</label>
        <div style={{ display: "flex", gap: 8 }}>
          <input id="pw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Mot de passe" style={{ ...input, marginBottom: 0 }} />
          <button className="btn s small" onClick={savePw} type="button">OK</button>
        </div>
      </div>

      <div className="chips" style={{ marginBottom: 14 }}>
        {(["gardes", "lieux", "annonces"] as Tab[]).map((t) => (
          <button key={t} type="button" className={"chipf" + (tab === t ? " on" : "")} aria-pressed={tab===t} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>
        ))}
      </div>

      {tab === "gardes" && (
        <div className="group">
          <label className="lb" htmlFor="ap">Pharmacie de garde</label>
          <select id="ap" value={pharmacy} onChange={(e) => setPharmacy(e.target.value)}>
            {pharmacies.map((p) => <option key={p.i} value={p.i}>{p.n}</option>)}
          </select>
          <label className="lb" htmlFor="ad">Jour</label>
          <select id="ad" value={day} onChange={(e) => setDay(e.target.value)}>
            {G.map((_, i) => <option key={i} value={i}>{dt(i)}</option>)}
          </select>
          <div className="btns" style={{ marginTop: 14 }}>
            <button type="button" className="btn p" onClick={onSaveGarde} disabled={busy || !pharmacy}>{busy ? "Enregistrement…" : "Enregistrer la garde"}</button>
          </div>
        </div>
      )}

      {tab === "lieux" && (
        <>
          <div className="group">
            <div className="mu s13" style={{ marginBottom: 10, fontWeight: 700 }}>{editingId ? "Modifier le lieu" : "Ajouter un lieu"}</div>
            <label className="lb">Nom</label>
            <input style={input} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <label className="lb">Type</label>
            <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as Kind })}>
              <option value="ph">Pharmacie</option><option value="cs">Centre de santé</option><option value="ho">Hôpital</option>
            </select>
            <label className="lb">Quartier</label>
            <input style={input} value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} />
            <label className="lb">Téléphone</label>
            <input style={input} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <label className="lb">Services</label>
            <input style={input} value={form.services} onChange={(e) => setForm({ ...form, services: e.target.value })} />
            <div style={{ display: "flex", gap: 8 }}>
              <div style={{ flex: 1 }}><label className="lb">X carte %</label><input style={input} type="number" value={form.mapX} onChange={(e) => setForm({ ...form, mapX: +e.target.value })} /></div>
              <div style={{ flex: 1 }}><label className="lb">Y carte %</label><input style={input} type="number" value={form.mapY} onChange={(e) => setForm({ ...form, mapY: +e.target.value })} /></div>
            </div>
            <label className="lb">Distance par défaut (m)</label>
            <input style={input} type="number" value={form.distanceM} onChange={(e) => setForm({ ...form, distanceM: +e.target.value })} />
            <div style={{ display: "flex", gap: 8 }}>
              <div style={{ flex: 1 }}><label className="lb">Latitude</label><input style={input} type="number" step="any" value={form.lat ?? ""} onChange={(e) => setForm({ ...form, lat: e.target.value === "" ? null : +e.target.value })} /></div>
              <div style={{ flex: 1 }}><label className="lb">Longitude</label><input style={input} type="number" step="any" value={form.lng ?? ""} onChange={(e) => setForm({ ...form, lng: e.target.value === "" ? null : +e.target.value })} /></div>
            </div>
            <label className="lb"><input type="checkbox" checked={form.alwaysOpen} onChange={(e) => setForm({ ...form, alwaysOpen: e.target.checked })} /> Ouvert 24h/24</label>
            {!form.alwaysOpen && (
              <div style={{ display: "flex", gap: 8 }}>
                <div style={{ flex: 1 }}><label className="lb">Ouverture (h)</label><input style={input} type="number" value={form.openHour ?? 8} onChange={(e) => setForm({ ...form, openHour: +e.target.value })} /></div>
                <div style={{ flex: 1 }}><label className="lb">Fermeture (h)</label><input style={input} type="number" value={form.closeHour ?? 20} onChange={(e) => setForm({ ...form, closeHour: +e.target.value })} /></div>
              </div>
            )}
            <div className="btns" style={{ marginTop: 14 }}>
              <button type="button" className="btn p" onClick={savePlace} disabled={busy}>{busy ? "..." : (editingId ? "Mettre à jour" : "Ajouter le lieu")}</button>
              {editingId && <button className="btn s" onClick={resetPlace} type="button">Annuler</button>}
            </div>
          </div>
          <h3>Lieux ({places.length})</h3>
          <div className="days">
            {places.map((p) => (
              <div key={p.i} className="day">
                <span className="t">
                  <b>{p.n}</b>
                  <span className="mu s13">{KL[p.k]} · {p.q}</span>
                </span>
                <div style={{ display: "flex", gap: 6 }}>
                  <button type="button" className="btn s small" onClick={() => startEdit(p)}>Éditer</button>
                  <button type="button" className="btn s small" onClick={() => deletePlace(p.i)}>Off</button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === "annonces" && (
        <>
          <div className="group">
            <div className="mu s13" style={{ marginBottom: 10, fontWeight: 700 }}>Nouvelle annonce</div>
            <label className="lb">Lieu</label>
            <select value={aForm.placeId} onChange={(e) => setAForm({ ...aForm, placeId: +e.target.value })}>
              {places.map((p) => <option key={p.i} value={p.i}>{p.n}</option>)}
            </select>
            <label className="lb">Tag</label>
            <input style={input} value={aForm.tag} onChange={(e) => setAForm({ ...aForm, tag: e.target.value })} placeholder="Vaccination" />
            <label className="lb">Titre</label>
            <input style={input} value={aForm.title} onChange={(e) => setAForm({ ...aForm, title: e.target.value })} />
            <label className="lb">Détail</label>
            <input style={input} value={aForm.detail} onChange={(e) => setAForm({ ...aForm, detail: e.target.value })} />
            <div className="btns" style={{ marginTop: 14 }}>
              <button type="button" className="btn p" onClick={addAnnouncement} disabled={busy}>{busy ? "..." : "Publier l'annonce"}</button>
            </div>
          </div>
          <h3>Annonces actives ({announcements.length})</h3>
          <div className="days">
            {announcements.map((a) => {
              const pl = places.find((p) => p.i === a.i);
              return (
                <div key={a.id} className="day">
                  <span className="t">
                    <b>{a.t}</b>
                    <span className="mu s13">{a.tag} · {pl?.n ?? ""}</span>
                  </span>
                  <button type="button" className="btn s small" onClick={() => deleteAnnouncement(a.id)}>Suppr.</button>
                </div>
              );
            })}
            {!announcements.length && <div className="mu s13">Aucune annonce.</div>}
          </div>
        </>
      )}
    </>
  );
}


