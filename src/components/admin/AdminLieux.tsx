"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, MapPin, Pencil, Plus, RefreshCw, RotateCcw, Search, X } from "lucide-react";
import { KL } from "@/lib/data";
import type { IndexedPlace, Kind } from "@/lib/types";
import { emptyPlace, useAdminData, type PlaceForm } from "./AdminData";
import { AlertBox, EmptyState, Field, PageHead } from "./admin-ui";

export default function AdminLieux() {
  const { places, busy, loading, error, refresh, savePlace, togglePlace, archivePlace } = useAdminData();
  const searchParams = useSearchParams();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<PlaceForm>(emptyPlace);
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  useEffect(() => { setQ(searchParams.get("q") ?? ""); }, [searchParams]);
  const [kind, setKind] = useState("");
  const [status, setStatus] = useState("");
  const [localError, setLocalError] = useState("");
  const [confirm, setConfirm] = useState<IndexedPlace | null>(null);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return places.filter((p) => {
      if (kind && p.k !== kind) return false;
      if (status === "ok" && p.active === false) return false;
      if (status === "no" && p.active !== false) return false;
      return !s || (p.n + " " + p.q + " " + p.t + " " + KL[p.k]).toLowerCase().includes(s);
    });
  }, [places, q, kind, status]);

  const startEdit = (p: IndexedPlace) => {
    setEditingId(p.i);
    setForm({
      name: p.n, kind: p.k, district: p.q, phone: p.t,
      mapX: p.x, mapY: p.y, distanceM: p.distanceM ?? 500,
      services: p.s, openHour: p.o, closeHour: p.c,
      alwaysOpen: p.a, lat: p.lat, lng: p.lng, active: p.active !== false,
    });
  };
  const reset = () => { setEditingId(null); setForm(emptyPlace); };

  const submit = async () => {
    if (!form.name.trim() || !form.district.trim() || !form.phone.trim()) {
      setLocalError("Nom, quartier et téléphone requis.");
      return;
    }
    setLocalError("");
    const ok = await savePlace(form, editingId);
    if (ok) reset();
  };

  return (
    <>
      <PageHead
        title="Lieux de santé"
        subtitle="Pharmacies, centres de santé et hôpitaux référencés dans l’application."
        actions={
          <button type="button" className="adm-btn" onClick={() => void refresh()} disabled={loading}>
            <RefreshCw size={16} aria-hidden="true" />
            <span>Actualiser</span>
          </button>
        }
      />

      {error && <AlertBox tone="no">{error}</AlertBox>}

      <div className="adm-grid adm-grid-2" style={{ alignItems: "start" }}>
        <section className="adm-card">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">{editingId ? <Pencil size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />} {editingId ? "Modifier le lieu" : "Ajouter un lieu"}</h2>
              <p className="adm-card-desc">Les champs marqués d’un astérisque sont obligatoires.</p>
            </div>
            {editingId && <button type="button" className="adm-btn adm-btn-sm" onClick={reset}>Annuler</button>}
          </div>

          {localError && <AlertBox tone="no">{localError}</AlertBox>}

          <Field label="Nom *">
            <input className="adm-input" value={form.name} onChange={(e) => { setForm({ ...form, name: e.target.value }); setLocalError(""); }} placeholder="Pharmacie du Centre" />
          </Field>
          <div className="adm-form-grid">
            <Field label="Type">
              <select className="adm-select" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as Kind })}>
                <option value="ph">Pharmacie</option>
                <option value="cs">Centre de santé</option>
                <option value="ho">Hôpital</option>
              </select>
            </Field>
            <Field label="Quartier *">
              <input className="adm-input" value={form.district} onChange={(e) => { setForm({ ...form, district: e.target.value }); setLocalError(""); }} placeholder="Centre-ville" />
            </Field>
          </div>
          <div className="adm-form-grid">
            <Field label="Téléphone *">
              <input className="adm-input" value={form.phone} onChange={(e) => { setForm({ ...form, phone: e.target.value }); setLocalError(""); }} placeholder="77 000 00 00" />
            </Field>
            <Field label="Distance par défaut (m)">
              <input className="adm-input" type="number" value={form.distanceM} onChange={(e) => setForm({ ...form, distanceM: +e.target.value })} />
            </Field>
          </div>
          <Field label="Services">
            <input className="adm-input" value={form.services} onChange={(e) => setForm({ ...form, services: e.target.value })} placeholder="Médicaments, conseils, tests rapides" />
          </Field>
          <div className="adm-form-grid">
            <Field label="Latitude">
              <input className="adm-input" type="number" step="any" value={form.lat ?? ""} onChange={(e) => setForm({ ...form, lat: e.target.value === "" ? null : +e.target.value })} placeholder="14.9498" />
            </Field>
            <Field label="Longitude">
              <input className="adm-input" type="number" step="any" value={form.lng ?? ""} onChange={(e) => setForm({ ...form, lng: e.target.value === "" ? null : +e.target.value })} placeholder="-16.8175" />
            </Field>
          </div>
          <div className="adm-form-grid">
            <Field label="Position carte X (%)">
              <input className="adm-input" type="number" value={form.mapX} onChange={(e) => setForm({ ...form, mapX: +e.target.value })} />
            </Field>
            <Field label="Position carte Y (%)">
              <input className="adm-input" type="number" value={form.mapY} onChange={(e) => setForm({ ...form, mapY: +e.target.value })} />
            </Field>
          </div>

          <label className="adm-check"><input type="checkbox" checked={form.alwaysOpen} onChange={(e) => setForm({ ...form, alwaysOpen: e.target.checked })} /> Ouvert 24h/24</label>
          {!form.alwaysOpen && (
            <div className="adm-form-grid">
              <Field label="Ouverture (h)">
                <input className="adm-input" type="number" min={0} max={23} value={form.openHour ?? 8} onChange={(e) => setForm({ ...form, openHour: +e.target.value })} />
              </Field>
              <Field label="Fermeture (h)">
                <input className="adm-input" type="number" min={0} max={24} value={form.closeHour ?? 20} onChange={(e) => setForm({ ...form, closeHour: +e.target.value })} />
              </Field>
            </div>
          )}
          <label className="adm-check"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Lieu actif (visible dans l’application)</label>

          <div className="adm-row" style={{ marginTop: 8 }}>
            <button type="button" className="adm-btn adm-btn-primary" onClick={() => void submit()} disabled={busy}>
              {editingId ? "Mettre à jour" : "Ajouter le lieu"}
            </button>
            {editingId && <button type="button" className="adm-btn" onClick={reset}>Annuler</button>}
          </div>
        </section>

        <section className="adm-card">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title"><MapPin size={18} aria-hidden="true" /> Lieux ({places.length})</h2>
              <p className="adm-card-desc">{filtered.length} résultat(s) affiché(s).</p>
            </div>
          </div>

          <div className="adm-filter-bar">
            <div className="adm-search-inline">
              <Search size={17} aria-hidden="true" />
              <input className="adm-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom, quartier, téléphone…" aria-label="Rechercher un lieu" />
            </div>
            <select className="adm-select" value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Filtrer par type">
              <option value="">Tous les types</option>
              <option value="ph">Pharmacies</option>
              <option value="cs">Centres de santé</option>
              <option value="ho">Hôpitaux</option>
            </select>
            <select className="adm-select" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filtrer par statut">
              <option value="">Tous les statuts</option>
              <option value="ok">Actifs</option>
              <option value="no">Inactifs</option>
            </select>
          </div>

          {loading && !places.length ? (
            <div className="adm-stack" style={{ gap: 10 }}>{Array.from({ length: 5 }, (_, i) => <div key={i} className="adm-skeleton" style={{ height: 56 }} />)}</div>
          ) : filtered.length ? (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Lieu</th>
                    <th>Type</th>
                    <th>Quartier</th>
                    <th>Statut</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p) => (
                    <tr key={p.i}>
                      <td>
                        <div className="adm-item-title">{p.n}</div>
                        <div className="adm-item-sub">{p.t}</div>
                      </td>
                      <td>{KL[p.k]}</td>
                      <td>{p.q}</td>
                      <td><span className={"adm-badge " + (p.active === false ? "no" : "ok")}>{p.active === false ? "Inactif" : "Actif"}</span></td>
                      <td>
                        <div className="adm-item-actions">
                          <button type="button" className="adm-btn adm-btn-sm" onClick={() => startEdit(p)} disabled={busy}>Éditer</button>
                          <button type="button" className="adm-btn adm-btn-sm" onClick={() => void togglePlace(p)} disabled={busy} title={p.active === false ? "Réactiver" : "Désactiver"}>
                            <RotateCcw size={14} aria-hidden="true" />
                            <span>{p.active === false ? "Activer" : "Désactiver"}</span>
                          </button>
                          <button type="button" className="adm-btn adm-btn-sm adm-btn-danger" onClick={() => setConfirm(p)} disabled={busy} aria-label={"Archiver " + p.n}>
                            <X size={14} aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="Aucun lieu trouvé" text="Modifiez vos filtres ou ajoutez un nouveau lieu." />
          )}
        </section>
      </div>

      {confirm && (
        <>
          <div className="adm-overlay" onClick={() => setConfirm(null)} aria-hidden="true" />
          <div className="adm-modal" role="dialog" aria-modal="true" aria-labelledby="adm-confirm-place">
            <span className="adm-modal-icon" aria-hidden="true"><AlertTriangle size={22} /></span>
            <h3 id="adm-confirm-place">Archiver « {confirm.n} » ?</h3>
            <p>Ce lieu ne sera plus visible dans l’application. L’action est enregistrée dans le journal d’audit.</p>
            <div className="adm-modal-actions">
              <button type="button" className="adm-btn" onClick={() => setConfirm(null)}>Annuler</button>
              <button type="button" className="adm-btn adm-btn-danger" disabled={busy} onClick={async () => {
                const target = confirm;
                setConfirm(null);
                await archivePlace(target);
              }}>Archiver</button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
