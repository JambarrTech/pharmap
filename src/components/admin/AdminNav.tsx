"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, CalendarDays, LayoutDashboard, MapPin, Megaphone, ScrollText } from "lucide-react";
import { useState } from "react";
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
  const { authed, login, requestOtp, loginOtp, logout } = useAdminAuth();
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [mode, setMode] = useState<"password" | "otp">("password");
  const [msg, setMsg] = useState("");

  const submitPassword = async () => {
    try {
      await login(password);
      setPassword("");
      setMsg("Connecté");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Erreur");
    }
  };

  const submitOtp = async () => {
    try {
      if (code) {
        await loginOtp(phone, code);
        setCode("");
        setMsg("Connecté");
      } else {
        await requestOtp(phone);
        setMsg("Code envoyé par SMS");
      }
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Erreur");
    }
  };

  return (
    <div className="admin-auth-panel">
      <div className="admin-auth-status">
        <span className={"admin-auth-dot" + (authed ? " on" : "")} />
        {authed === null ? "Vérification…" : authed ? "Connecté" : "Non connecté"}
      </div>
      {authed ? (
        <button type="button" className="admin-auth-btn" onClick={() => void logout()}>
          Se déconnecter
        </button>
      ) : (
        <>
          {mode === "password" ? (
            <>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mot de passe admin"
                aria-label="Mot de passe admin"
                className="admin-auth-input"
                autoComplete="current-password"
              />
              <button type="button" className="admin-auth-btn" onClick={() => void submitPassword()}>
                Se connecter
              </button>
            </>
          ) : (
            <>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Téléphone (ex. 77 000 00 00)"
                aria-label="Numéro de téléphone"
                className="admin-auth-input"
                autoComplete="tel"
              />
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder="Code à 6 chiffres (optionnel)"
                aria-label="Code OTP à 6 chiffres"
                className="admin-auth-input"
              />
              <button type="button" className="admin-auth-btn" onClick={() => void submitOtp()}>
                {code ? "Valider le code" : "Recevoir le code"}
              </button>
            </>
          )}
          <button type="button" className="admin-auth-btn" onClick={() => { setMode(mode === "password" ? "otp" : "password"); setMsg(""); }}>
            {mode === "password" ? "Connexion par code SMS" : "Connexion par mot de passe"}
          </button>
        </>
      )}
      {msg && <p className="admin-auth-msg" role="status">{msg}</p>}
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
