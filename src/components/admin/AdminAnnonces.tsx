"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, Megaphone, Pencil, Plus, RefreshCw, RotateCcw, Search, X } from "lucide-react";
import type { Announcement } from "@/lib/types";
import { emptyAnnouncement, useAdminData, type AnnouncementForm } from "./AdminData";
import { AlertBox, EmptyState, Field, PageHead } from "./admin-ui";

const ICON_LABELS: Record<Announcement["icon"], string> = {
  shield: "Bouclier",
  flask: "Flacon",
  drop: "Goutte",
};

export default function AdminAnnonces() {
  const { places, announcements, busy, loading, error, refresh, saveAnnouncement, toggleAnnouncement, archiveAnnouncement } = useAdminData();
  const searchParams = useSearchParams();
  const [editingA, setEditingA] = useState<number | null>(null);
  const [aForm, setAForm] = useState<AnnouncementForm>(emptyAnnouncement);
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  useEffect(() => { setQ(searchParams.get("q") ?? ""); }, [searchParams]);
  const [status, setStatus] = useState("");
  const [localError, setLocalError] = useState("");
  const [confirm, setConfirm] = useState<Announcement | null>(null);

  useEffect(() => {
    if (!aForm.placeId && places[0]) setAForm((f) => ({ ...f, placeId: places[0].i }));
  }, [places, aForm.placeId]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return announcements.filter((a) => {
      if (status === "ok" && a.active === false) return false;
      if (status === "no" && a.active !== false) return false;
      const place = places.find((p) => p.i === a.i);
      return !s || (a.t + " " + a.tag + " " + (place?.n ?? "")).toLowerCase().includes(s);
    });
  }, [announcements, places, q, status]);

  const startEditA = (a: Announcement) => {
    setEditingA(a.id);
    setAForm({
      placeId: a.i, tag: a.tag, title: a.t, detail: a.x,
      color1: a.c1, color2: a.c2, icon: a.icon, active: a.active !== false,
    });
  };
  const resetA = () => { setEditingA(null); setAForm({ ...emptyAnnouncement, placeId: places[0]?.i ?? 0 }); };

  const submit = async () => {
    if (!aForm.placeId || !aForm.tag.trim() || !aForm.title.trim()) {
      setLocalError("Lieu, tag et titre requis.");
      return;
    }
    setLocalError("");
    const ok = await saveAnnouncement(aForm, editingA);
    if (ok) resetA();
  };

  return (
    <>
      <PageHead
        title="Annonces"
        subtitle="Diffusez les informations officielles : vaccination, dépistage, dons et campagnes."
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
              <h2 className="adm-card-title">{editingA ? <Pencil size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />} {editingA ? "Modifier l’annonce" : "Nouvelle annonce"}</h2>
              <p className="adm-card-desc">Les champs obligatoires sont indiqués par un astérisque.</p>
            </div>
            {editingA && <button type="button" className="adm-btn adm-btn-sm" onClick={resetA}>Annuler</button>}
          </div>

          {localError && <AlertBox tone="no">{localError}</AlertBox>}

          <Field label="Lieu *">
            <select className="adm-select" value={aForm.placeId} onChange={(e) => { setAForm({ ...aForm, placeId: +e.target.value }); setLocalError(""); }}>
              <option value={0}>— Choisir un lieu —</option>
              {places.map((p) => <option key={p.i} value={p.i}>{p.n}</option>)}
            </select>
          </Field>
          <div className="adm-form-grid">
            <Field label="Tag *">
              <input className="adm-input" value={aForm.tag} onChange={(e) => { setAForm({ ...aForm, tag: e.target.value }); setLocalError(""); }} placeholder="Vaccination" />
            </Field>
            <Field label="Icône">
              <select className="adm-select" value={aForm.icon} onChange={(e) => setAForm({ ...aForm, icon: e.target.value as Announcement["icon"] })}>
                {(Object.keys(ICON_LABELS) as Announcement["icon"][]).map((k) => <option key={k} value={k}>{ICON_LABELS[k]}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Titre *">
            <input className="adm-input" value={aForm.title} onChange={(e) => { setAForm({ ...aForm, title: e.target.value }); setLocalError(""); }} placeholder="Vaccination gratuite des enfants" />
          </Field>
          <Field label="Détail">
            <input className="adm-input" value={aForm.detail} onChange={(e) => setAForm({ ...aForm, detail: e.target.value })} placeholder="Chaque mercredi, de 8h à 12h." />
          </Field>
          <div className="adm-form-grid">
            <Field label="Couleur 1">
              <input className="adm-input" type="color" value={aForm.color1} onChange={(e) => setAForm({ ...aForm, color1: e.target.value })} />
            </Field>
            <Field label="Couleur 2">
              <input className="adm-input" type="color" value={aForm.color2} onChange={(e) => setAForm({ ...aForm, color2: e.target.value })} />
            </Field>
          </div>

          <label className="adm-check"><input type="checkbox" checked={aForm.active} onChange={(e) => setAForm({ ...aForm, active: e.target.checked })} /> Annonce active</label>

          <div className="adm-row" style={{ marginTop: 8 }}>
            <button type="button" className="adm-btn adm-btn-primary" onClick={() => void submit()} disabled={busy}>
              {editingA ? "Mettre à jour" : "Publier l’annonce"}
            </button>
            {editingA && <button type="button" className="adm-btn" onClick={resetA}>Annuler</button>}
          </div>
        </section>

        <section className="adm-card">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title"><Megaphone size={18} aria-hidden="true" /> Annonces ({announcements.length})</h2>
              <p className="adm-card-desc">{filtered.length} résultat(s) affiché(s).</p>
            </div>
          </div>

          <div className="adm-filter-bar">
            <div className="adm-search-inline">
              <Search size={17} aria-hidden="true" />
              <input className="adm-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Titre, tag, lieu…" aria-label="Rechercher une annonce" />
            </div>
            <select className="adm-select" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filtrer par statut">
              <option value="">Tous les statuts</option>
              <option value="ok">Actives</option>
              <option value="no">Inactives</option>
            </select>
          </div>

          {loading && !announcements.length ? (
            <div className="adm-stack" style={{ gap: 10 }}>{Array.from({ length: 4 }, (_, i) => <div key={i} className="adm-skeleton" style={{ height: 64 }} />)}</div>
          ) : filtered.length ? (
            <div className="adm-list">
              {filtered.map((a) => {
                const pl = places.find((p) => p.i === a.i);
                return (
                  <div key={a.id} className="adm-list-item">
                    <div className="adm-item-main">
                      <div className="adm-item-title">
                        {a.t}
                        <span className={"adm-badge " + (a.active === false ? "no" : "ok")}>{a.active === false ? "Inactive" : "Active"}</span>
                      </div>
                      <div className="adm-item-sub">
                        <span className="adm-badge muted plain" style={{ marginRight: 8 }}>{a.tag}</span>
                        {pl?.n ?? "Lieu inconnu"}
                      </div>
                    </div>
                    <div className="adm-item-actions">
                      <button type="button" className="adm-btn adm-btn-sm" onClick={() => startEditA(a)} disabled={busy}>Éditer</button>
                      <button type="button" className="adm-btn adm-btn-sm" onClick={() => void toggleAnnouncement(a)} disabled={busy}>
                        <RotateCcw size={14} aria-hidden="true" />
                        <span>{a.active === false ? "Activer" : "Désactiver"}</span>
                      </button>
                      <button type="button" className="adm-btn adm-btn-sm adm-btn-danger" onClick={() => setConfirm(a)} disabled={busy} aria-label={"Expirer " + a.t}>
                        <X size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState title="Aucune annonce trouvée" text="Modifiez vos filtres ou publiez une nouvelle annonce." />
          )}
        </section>
      </div>

      {confirm && (
        <>
          <div className="adm-overlay" onClick={() => setConfirm(null)} aria-hidden="true" />
          <div className="adm-modal" role="dialog" aria-modal="true" aria-labelledby="adm-confirm-ann">
            <span className="adm-modal-icon" aria-hidden="true"><AlertTriangle size={22} /></span>
            <h3 id="adm-confirm-ann">Expirer « {confirm.t} » ?</h3>
            <p>Cette annonce ne sera plus diffusée dans l’application. L’action est enregistrée dans le journal d’audit.</p>
            <div className="adm-modal-actions">
              <button type="button" className="adm-btn" onClick={() => setConfirm(null)}>Annuler</button>
              <button type="button" className="adm-btn adm-btn-danger" disabled={busy} onClick={async () => {
                const target = confirm;
                setConfirm(null);
                await archiveAnnouncement(target);
              }}>Expirer</button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
