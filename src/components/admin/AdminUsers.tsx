"use client";

import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, RefreshCw, ShieldCheck, Users } from "lucide-react";
import { useAdminAuth } from "./AdminAuth";
import { AlertBox, EmptyState, Field, PageHead } from "./admin-ui";

type AdminUser = {
  id: string;
  phone: string;
  name: string;
  role: "super_admin" | "moderateur" | "pharmacien";
  placeId: number | null;
  active: boolean;
  lastLoginAt: string | null;
  createdAt: string;
};

type Form = {
  phone: string;
  name: string;
  role: AdminUser["role"];
  placeId: string;
  password: string;
};

const emptyForm: Form = { phone: "", name: "", role: "pharmacien", placeId: "", password: "" };
const ROLE_LABELS: Record<AdminUser["role"], string> = {
  super_admin: "Super admin",
  moderateur: "Modérateur",
  pharmacien: "Pharmacien",
};

export default function AdminUsers() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [places, setPlaces] = useState<{ i: number; n: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState<Form>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const { id: myId } = useAdminAuth();

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [u, p] = await Promise.all([
        fetch("/api/admin/users", { credentials: "include", cache: "no-store" }),
        fetch("/api/places?all=1", { credentials: "include", cache: "no-store" }),
      ]);
      if (!u.ok) throw new Error("Impossible de charger les utilisateurs.");
      const ud = (await u.json()) as { users: AdminUser[] };
      const pd = p.ok ? (await p.json()) as { places: { i: number; n: string }[] } : { places: [] };
      setUsers(ud.users ?? []);
      setPlaces(pd.places ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const api = async (path: string, init: RequestInit) => {
    const res = await fetch(path, {
      ...init,
      credentials: "include",
      cache: "no-store",
      headers: { "Content-Type": "application/json", ...((init.headers as Record<string, string>) ?? {}) },
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) throw new Error(data.error || "Action refusée.");
  };

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      if (editingId) {
        const update: Record<string, unknown> = {
          name: form.name,
          role: form.role,
          placeId: form.placeId ? Number(form.placeId) : null,
        };
        if (form.password) update.password = form.password;
        await api(`/api/admin/users/${editingId}`, { method: "PATCH", body: JSON.stringify(update) });
      } else {
        await api("/api/admin/users", {
          method: "POST",
          body: JSON.stringify({
            phone: form.phone,
            name: form.name,
            role: form.role,
            placeId: form.placeId ? Number(form.placeId) : null,
            password: form.password,
          }),
        });
      }
      setForm(emptyForm);
      setEditingId(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (u: AdminUser) => {
    setEditingId(u.id);
    setForm({ phone: u.phone, name: u.name, role: u.role, placeId: u.placeId ? String(u.placeId) : "", password: "" });
  };

  const toggleActive = async (u: AdminUser) => {
    setBusy(true);
    setError("");
    try {
      await api(`/api/admin/users/${u.id}`, { method: "PATCH", body: JSON.stringify({ active: !u.active }) });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHead
        title="Utilisateurs & accès"
        subtitle="Comptes administrateur, modérateurs et pharmaciens, avec rôles et périmètre."
        actions={
          <button type="button" className="adm-btn" onClick={() => void load()} disabled={loading}>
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
              <h2 className="adm-card-title">{editingId ? <Pencil size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />} {editingId ? "Modifier le compte" : "Créer un compte"}</h2>
              <p className="adm-card-desc">Mot de passe : 10 caractères minimum, stocké haché (scrypt).</p>
            </div>
            {editingId && <button type="button" className="adm-btn adm-btn-sm" onClick={() => { setEditingId(null); setForm(emptyForm); }}>Annuler</button>}
          </div>

          <Field label="Email (identifiant) *">
            <input className="adm-input" type="email" autoComplete="off" value={form.phone} disabled={Boolean(editingId)} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="pharmacien@pharmap.sn" />
          </Field>
          <Field label="Nom *">
            <input className="adm-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nom complet" />
          </Field>
          <div className="adm-form-grid">
            <Field label="Rôle">
              <select className="adm-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as AdminUser["role"] })}>
                <option value="pharmacien">Pharmacien</option>
                <option value="moderateur">Modérateur</option>
                <option value="super_admin">Super admin</option>
              </select>
            </Field>
            <Field label="Lieu rattaché (pharmacien)">
              <select className="adm-select" value={form.placeId} onChange={(e) => setForm({ ...form, placeId: e.target.value })}>
                <option value="">Aucun</option>
                {places.map((p) => <option key={p.i} value={p.i}>{p.n}</option>)}
              </select>
            </Field>
          </div>
          <Field label={editingId ? "Nouveau mot de passe (optionnel)" : "Mot de passe *"}>
            <input className="adm-input" type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="10 caractères minimum" />
          </Field>

          <div className="adm-row" style={{ marginTop: 8 }}>
            <button type="button" className="adm-btn adm-btn-primary" onClick={() => void submit()} disabled={busy}>
              {editingId ? "Mettre à jour" : "Créer le compte"}
            </button>
            {editingId && <button type="button" className="adm-btn" onClick={() => { setEditingId(null); setForm(emptyForm); }}>Annuler</button>}
          </div>
        </section>

        <section className="adm-card">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title"><Users size={18} aria-hidden="true" /> Comptes ({users.length})</h2>
              <p className="adm-card-desc">La désactivation révoque immédiatement toutes les sessions.</p>
            </div>
          </div>
          {loading && !users.length ? (
            <div className="adm-stack" style={{ gap: 10 }}>{Array.from({ length: 4 }, (_, i) => <div key={i} className="adm-skeleton" style={{ height: 56 }} />)}</div>
          ) : users.length ? (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Compte</th>
                    <th>Rôle</th>
                    <th>Lieu</th>
                    <th>Statut</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <div className="adm-item-title">{u.name}</div>
                        <div className="adm-item-sub">{u.phone}</div>
                      </td>
                      <td>{ROLE_LABELS[u.role] ?? u.role}</td>
                      <td>{u.placeId ? (places.find((p) => p.i === u.placeId)?.n ?? `#${u.placeId}`) : "—"}</td>
                      <td><span className={"adm-badge " + (u.active ? "ok" : "no")}>{u.active ? "Actif" : "Inactif"}</span></td>
                      <td>
                        <div className="adm-item-actions">
                          <button type="button" className="adm-btn adm-btn-sm" onClick={() => startEdit(u)} disabled={busy}>Éditer</button>
                          {u.id !== myId && (
                            <button type="button" className="adm-btn adm-btn-sm" onClick={() => void toggleActive(u)} disabled={busy}>
                              {u.active ? "Désactiver" : "Activer"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="Aucun compte" text="Créez le premier compte utilisateur." icon={<ShieldCheck size={22} />} />
          )}
        </section>
      </div>
    </>
  );
}
