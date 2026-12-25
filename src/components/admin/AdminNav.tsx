"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, CalendarDays, LayoutDashboard, LogOut, MapPin, Megaphone, ScrollText } from "lucide-react";
import { useAdminAuth } from "./AdminAuth";

const LINKS = [
  { href: "/admin", label: "Vue d’ensemble", short: "Accueil", Icon: LayoutDashboard },
  { href: "/admin/gardes", label: "Gardes", short: "Gardes", Icon: CalendarDays },
  { href: "/admin/lieux", label: "Lieux", short: "Lieux", Icon: MapPin },
  { href: "/admin/annonces", label: "Annonces", short: "Annonces", Icon: Megaphone },
  { href: "/admin/statistiques", label: "Statistiques", short: "Stats", Icon: BarChart3 },
  { href: "/admin/audit", label: "Journal d’audit", short: "Audit", Icon: ScrollText },
] as const;

function isActive(path: string, href: string) {
  return href === "/admin" ? path === href : path.startsWith(href);
}

export function AdminAuthPanel() {
  const { authed, role, logout } = useAdminAuth();

  return (
    <div className="admin-auth-panel">
      <div className="admin-auth-status">
        <span className={"admin-auth-dot" + (authed ? " on" : "")} />
        {authed ? "Connecté" : "Non connecté"}
      </div>
      {authed && (
        <div className="admin-auth-role" aria-label="Rôle">
          {role === "super_admin" ? "Super administrateur" : "Administrateur"}
        </div>
      )}
      {authed && (
        <button type="button" className="admin-auth-btn" onClick={() => void logout()}>
          <LogOut size={16} aria-hidden="true" />
          <span>Se déconnecter</span>
        </button>
      )}
    </div>
  );
}

export default function AdminNav() {
  const path = usePathname();

  return (
    <nav className="admin-nav" aria-label="Navigation de l'administration">
      {LINKS.map(({ href, label, Icon }) => {
        const active = isActive(path, href);
        return (
          <Link key={href} href={href} className={"admin-nav-link" + (active ? " on" : "")} aria-current={active ? "page" : undefined}>
            <Icon size={19} strokeWidth={2} aria-hidden="true" />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminMobileTabs() {
  const path = usePathname();

  return (
    <nav className="admin-mobile-tabs" aria-label="Navigation mobile de l'administration">
      {LINKS.map(({ href, label, short, Icon }) => {
        const active = isActive(path, href);
        return (
          <Link key={href} href={href} className={"admin-mobile-link" + (active ? " on" : "")} aria-current={active ? "page" : undefined}>
            <Icon size={20} strokeWidth={2} aria-hidden="true" />
            <span>{short ?? label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
