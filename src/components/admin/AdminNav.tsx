"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, CalendarDays, LayoutDashboard, LogOut, MapPin, Megaphone, ScrollText, LifeBuoy, Users } from "lucide-react";
import { useAdminAuth } from "./AdminAuth";

export const ADMIN_LINKS = [
  { href: "/admin", label: "Vue d’ensemble", Icon: LayoutDashboard },
  { href: "/admin/gardes", label: "Gardes", Icon: CalendarDays },
  { href: "/admin/lieux", label: "Lieux", Icon: MapPin },
  { href: "/admin/annonces", label: "Annonces", Icon: Megaphone },
  { href: "/admin/statistiques", label: "Statistiques", Icon: BarChart3 },
  { href: "/admin/audit", label: "Journal d’audit", Icon: ScrollText },
] as const;

export function isActive(path: string, href: string) {
  return href === "/admin" ? path === href : path.startsWith(href);
}

export function getAdminLinks(role: string | null) {
  return role === "super_admin"
    ? [...ADMIN_LINKS, { href: "/admin/utilisateurs", label: "Utilisateurs", Icon: Users }]
    : [...ADMIN_LINKS];
}

export function AdminNavList({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname();
  const { role } = useAdminAuth();
  const links = getAdminLinks(role);
  return (
    <>
      <div className="adm-nav-label">Menu principal</div>
      <nav className="adm-nav" aria-label="Navigation de l’administration">
        {links.map(({ href, label, Icon }) => {
          const active = isActive(path, href);
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              className={"adm-nav-link" + (active ? " on" : "")}
              aria-current={active ? "page" : undefined}
            >
              <Icon size={19} strokeWidth={2.1} aria-hidden="true" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}

export function AdminSidebarFoot() {
  const { authed, role, logout } = useAdminAuth();
  return (
    <div className="adm-sidebar-foot">
      <div className="adm-help">
        <span className="adm-help-icon" aria-hidden="true"><LifeBuoy size={17} /></span>
        <div>
          <div className="adm-help-title">Besoin d’aide ?</div>
          <div className="adm-help-text">Gardes, lieux et annonces sont synchronisés en temps réel avec l’application.</div>
        </div>
      </div>
      <div className="adm-profile" aria-label="Compte administrateur">
        <span className="adm-avatar" aria-hidden="true">AD</span>
        <div className="adm-profile-meta">
          <div className="adm-profile-name">Administrateur</div>
          <div className="adm-profile-role">{role === "super_admin" ? "Super administrateur" : "Administrateur"}</div>
        </div>
      </div>
      {authed && (
        <button type="button" className="adm-logout" onClick={() => void logout()}>
          <LogOut size={16} aria-hidden="true" />
          <span>Se déconnecter</span>
        </button>
      )}
    </div>
  );
}
