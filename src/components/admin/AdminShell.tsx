"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  CheckCircle2,
  ChevronDown,
  LogOut,
  Menu,
  RefreshCw,
  Search,
  User,
  X,
} from "lucide-react";
import { KL } from "@/lib/data";
import { AdminAuthProvider, useAdminAuth } from "./AdminAuth";
import { AdminDataProvider, useAdminData } from "./AdminData";
import { AdminNavList, AdminSidebarFoot, getAdminLinks } from "./AdminNav";
import AdminLogin from "./AdminLogin";
import BrandMark from "./BrandMark";

function AdminDashboardShell({ children }: { children: ReactNode }) {
  const { places, announcements, gardes, loading, error, refresh, toast, dismissToast } = useAdminData();
  const { role, logout } = useAdminAuth();
  const path = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const rootRef = useRef<HTMLDivElement>(null);

  const [drawer, setDrawer] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [search, setSearch] = useState(() => searchParams.get("q") ?? "");
  const [searchOpen, setSearchOpen] = useState(false);
  const searchTimer = useRef<number | null>(null);

  useEffect(() => {
    setDrawer(false);
    setNotifOpen(false);
    setProfileOpen(false);
    setSearchOpen(false);
  }, [path]);

  useEffect(() => {
    setSearch(searchParams.get("q") ?? "");
  }, [path, searchParams]);

  const pushSearch = (next: string) => {
    if (searchTimer.current != null) window.clearTimeout(searchTimer.current);
    const sp = new URLSearchParams(searchParams.toString());
    if (next.trim()) sp.set("q", next.trim());
    else sp.delete("q");
    const qs = sp.toString();
    router.replace(qs ? `${path}?${qs}` : path, { scroll: false });
  };

  const onSearchChange = (value: string) => {
    setSearch(value);
    setSearchOpen(true);
    if (searchTimer.current != null) window.clearTimeout(searchTimer.current);
    searchTimer.current = window.setTimeout(() => pushSearch(value), 250);
  };

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
        setProfileOpen(false);
        setSearchOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawer(false);
        setNotifOpen(false);
        setProfileOpen(false);
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const missing = useMemo(() => gardes.filter((g) => !g.placeName), [gardes]);
  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return { links: [], places: [], announcements: [] };
    return {
      links: getAdminLinks(role).filter((l) => l.label.toLowerCase().includes(q)).slice(0, 4),
      places: places.filter((p) => (p.n + " " + p.q + " " + KL[p.k]).toLowerCase().includes(q)).slice(0, 4),
      announcements: announcements.filter((a) => (a.t + " " + a.tag).toLowerCase().includes(q)).slice(0, 4),
    };
  }, [search, places, announcements, role]);
  const hasResults = searchResults.links.length + searchResults.places.length + searchResults.announcements.length > 0;

  const renderResults = (inDrawer: boolean) => (
    <div className="adm-popover" style={inDrawer ? { left: 0, right: 0, width: "auto", top: "calc(100% + 6px)" } : { left: 0, right: "auto", width: 380 }}>
      <div className="adm-popover-head">
        <span className="adm-popover-title">Résultats</span>
        <span className="adm-popover-sub">« {search.trim()} »</span>
      </div>
      {!hasResults && <div className="adm-popover-sub">Aucun résultat.</div>}
      {searchResults.links.length > 0 && (
        <>
          <div className="adm-nav-label" style={{ color: "var(--adm-muted)", padding: "4px 8px" }}>Pages</div>
          {searchResults.links.map(({ href, label }) => (
            <Link key={href} href={href} className="adm-menu-item" onClick={() => { setSearchOpen(false); if (inDrawer) setDrawer(false); }}>
              <span>{label}</span>
            </Link>
          ))}
        </>
      )}
      {searchResults.places.length > 0 && (
        <>
          <div className="adm-nav-label" style={{ color: "var(--adm-muted)", padding: "8px 8px 4px" }}>Lieux</div>
          {searchResults.places.map((p) => (
            <Link key={p.i} href="/admin/lieux" className="adm-menu-item" onClick={() => { setSearch(""); setSearchOpen(false); if (inDrawer) setDrawer(false); }}>
              <span>{p.n} <small style={{ color: "var(--adm-muted)", fontWeight: 600 }}>· {KL[p.k]}</small></span>
            </Link>
          ))}
        </>
      )}
      {searchResults.announcements.length > 0 && (
        <>
          <div className="adm-nav-label" style={{ color: "var(--adm-muted)", padding: "8px 8px 4px" }}>Annonces</div>
          {searchResults.announcements.map((a) => (
            <Link key={a.id} href="/admin/annonces" className="adm-menu-item" onClick={() => { setSearch(""); setSearchOpen(false); if (inDrawer) setDrawer(false); }}>
              <span>{a.t}</span>
            </Link>
          ))}
        </>
      )}
    </div>
  );

  return (
    <div className="adm-root" ref={rootRef}>
      {drawer && <div className="adm-overlay" onClick={() => setDrawer(false)} aria-hidden="true" />}
      <div className="adm-layout">
        <aside className={"adm-sidebar" + (drawer ? " open" : "")} aria-label="Menu latéral">
          <div className="adm-brand">
            <span className="adm-brand-mark"><BrandMark size={34} /></span>
            <div>
              <div className="adm-brand-name">PHARMAP</div>
              <div className="adm-brand-tag">Santé • Gestion • Confiance</div>
            </div>
          </div>
          <div className="adm-nav-label adm-mobile-only">Recherche rapide</div>
          <div className="adm-mobile-only" style={{ padding: "0 6px 14px" }}>
            <div className="adm-topbar-search" style={{ maxWidth: "none" }}>
              <Search size={17} aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                onFocus={() => setSearchOpen(true)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); pushSearch(search); setSearchOpen(false); } }}
                placeholder="Rechercher…"
                aria-label="Recherche rapide"
              />
              {searchOpen && search.trim() && renderResults(true)}
            </div>
          </div>
          <AdminNavList onNavigate={() => setDrawer(false)} />
          <AdminSidebarFoot />
        </aside>

        <div className="adm-main">
          <header className="adm-topbar">
            <button
              type="button"
              className="adm-icon-btn adm-hamburger"
              onClick={() => setDrawer((v) => !v)}
              aria-label={drawer ? "Fermer le menu" : "Ouvrir le menu"}
              aria-expanded={drawer}
            >
              {drawer ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            </button>

            <div className="adm-topbar-search">
              <Search size={17} aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                onFocus={() => setSearchOpen(true)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); pushSearch(search); setSearchOpen(false); } }}
                placeholder="Rechercher un lieu, une annonce, une page…"
                aria-label="Recherche globale"
              />
              {searchOpen && search.trim() && renderResults(false)}
            </div>

            <div className="adm-topbar-spacer" />

            <div className="adm-topbar-actions">
              <button type="button" className="adm-icon-btn" onClick={() => void refresh()} disabled={loading} aria-label="Actualiser les données" title="Actualiser les données">
                <RefreshCw size={18} aria-hidden="true" />
              </button>

              <div className="adm-menu-wrap">
                <button
                  type="button"
                  className="adm-icon-btn"
                  onClick={() => { setNotifOpen((v) => !v); setProfileOpen(false); }}
                  aria-label={"Notifications" + (missing.length ? ` (${missing.length} garde(s) manquante(s))` : "")}
                  aria-expanded={notifOpen}
                >
                  <Bell size={18} aria-hidden="true" />
                  {missing.length > 0 && <span className="adm-dot" aria-hidden="true" />}
                </button>
                {notifOpen && (
                  <div className="adm-popover" role="region" aria-label="Notifications">
                    <div className="adm-popover-head">
                      <span className="adm-popover-title">Notifications</span>
                      <span className="adm-popover-sub">{missing.length + (error ? 1 : 0)} alerte(s)</span>
                    </div>
                    {error && (
                      <div className="adm-notif">
                        <span className="adm-notif-icon" aria-hidden="true"><AlertCircle size={17} /></span>
                        <div>
                          <div className="adm-notif-title">Synchronisation interrompue</div>
                          <div className="adm-notif-text">{error}</div>
                        </div>
                      </div>
                    )}
                    {missing.map((g) => (
                      <Link key={g.date} href="/admin/gardes" className="adm-notif" onClick={() => setNotifOpen(false)}>
                        <span className="adm-notif-icon" aria-hidden="true"><AlertTriangle size={17} /></span>
                        <div>
                          <div className="adm-notif-title">Garde non définie · {g.date}</div>
                          <div className="adm-notif-text">Aucune pharmacie assignée pour ce jour. Cliquer pour planifier.</div>
                        </div>
                      </Link>
                    ))}
                    {!missing.length && !error && (
                      <div className="adm-notif">
                        <span className="adm-notif-icon ok" aria-hidden="true"><CheckCircle2 size={17} /></span>
                        <div>
                          <div className="adm-notif-title">Tout est à jour</div>
                          <div className="adm-notif-text">Les 7 prochains jours sont couverts.</div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="adm-menu-wrap">
                <button
                  type="button"
                  className="adm-topbar-profile"
                  onClick={() => { setProfileOpen((v) => !v); setNotifOpen(false); }}
                  aria-expanded={profileOpen}
                  aria-label="Menu du compte"
                >
                  <span className="adm-avatar" aria-hidden="true">AD</span>
                  <span className="adm-topbar-profile-name">Admin</span>
                  <ChevronDown size={15} aria-hidden="true" />
                </button>
                {profileOpen && (
                  <div className="adm-popover adm-popover-narrow" role="menu">
                    <div style={{ padding: "10px 12px 12px", borderBottom: "1px solid var(--adm-border)", marginBottom: 6 }}>
                      <div className="adm-popover-title">Administrateur</div>
                      <div className="adm-popover-sub">{role === "super_admin" ? "Super administrateur" : "Administrateur"}</div>
                    </div>
                    <button type="button" className="adm-menu-item" role="menuitem" onClick={() => { setProfileOpen(false); setDrawer(true); }}>
                      <User size={16} aria-hidden="true" />
                      <span>Menu &amp; profil</span>
                    </button>
                    <button type="button" className="adm-menu-item danger" role="menuitem" onClick={() => void logout()}>
                      <LogOut size={16} aria-hidden="true" />
                      <span>Se déconnecter</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          <div className="adm-content">
            <div className="adm-content-inner">{children}</div>
          </div>
        </div>
      </div>

      {toast && (
        <div className={"adm-toast" + (toast.tone === "no" ? " no" : "")} role="status" aria-live="polite">
          {toast.tone === "ok" ? <CheckCircle2 size={18} aria-hidden="true" /> : <AlertCircle size={18} aria-hidden="true" />}
          <span>{toast.text}</span>
          <button type="button" onClick={dismissToast} aria-label="Fermer la notification" style={{ border: 0, background: "transparent", color: "inherit", cursor: "pointer", display: "flex", marginLeft: 4 }}>
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

function AdminGate({ children }: { children: ReactNode }) {
  const { authed } = useAdminAuth();

  if (authed === null) {
    return (
      <div className="adm-loading-screen" role="status" aria-live="polite">
        <div className="adm-loading-mark" aria-hidden="true" />
        <p>Chargement de l’espace d’administration…</p>
      </div>
    );
  }

  if (!authed) return <AdminLogin />;

  return (
    <AdminDataProvider>
      <AdminDashboardShell>{children}</AdminDashboardShell>
    </AdminDataProvider>
  );
}

export default function AdminShell({ children }: { children: ReactNode }) {
  useEffect(() => {
    const prev = document.body.style.display;
    document.body.style.display = "block";
    return () => {
      document.body.style.display = prev;
    };
  }, []);

  return (
    <AdminAuthProvider>
      <AdminGate>{children}</AdminGate>
    </AdminAuthProvider>
  );
}
