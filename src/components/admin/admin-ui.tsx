"use client";

import type { ReactNode } from "react";
import { AlertCircle, CheckCircle2, Inbox } from "lucide-react";

export function PageHead({ title, subtitle, actions }: { title: string; subtitle: string; actions?: ReactNode }) {
  return (
    <div className="adm-page-head">
      <div>
        <h1 className="adm-title">{title}</h1>
        <p className="adm-subtitle">{subtitle}</p>
      </div>
      {actions && <div className="adm-head-actions">{actions}</div>}
    </div>
  );
}

export function AlertBox({ tone, children }: { tone: "ok" | "no"; children: ReactNode }) {
  return (
    <div className={"adm-alert " + tone} role={tone === "no" ? "alert" : "status"}>
      {tone === "ok" ? <CheckCircle2 size={17} aria-hidden="true" /> : <AlertCircle size={17} aria-hidden="true" />}
      <span>{children}</span>
    </div>
  );
}

export function EmptyState({ title, text, icon }: { title: string; text?: string; icon?: ReactNode }) {
  return (
    <div className="adm-empty">
      <span className="adm-empty-icon" aria-hidden="true">{icon ?? <Inbox size={22} />}</span>
      <div className="adm-empty-title">{title}</div>
      {text && <div className="adm-empty-text">{text}</div>}
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="adm-field">
      <label className="adm-label">{label}</label>
      {children}
    </div>
  );
}

export function BannerArt() {
  return (
    <div className="adm-banner-art" aria-hidden="true">
      <svg viewBox="0 0 220 160" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="164" cy="48" r="54" fill="#D1FAE5" fillOpacity=".16" />
        <rect x="34" y="24" width="126" height="116" rx="18" fill="#FFFFFF" fillOpacity=".14" stroke="#D1FAE5" strokeOpacity=".45" />
        <rect x="50" y="42" width="62" height="8" rx="4" fill="#D1FAE5" fillOpacity=".85" />
        <rect x="50" y="58" width="94" height="6" rx="3" fill="#ECFDF5" fillOpacity=".55" />
        <rect x="50" y="80" width="94" height="22" rx="8" fill="#ECFDF5" fillOpacity=".18" stroke="#D1FAE5" strokeOpacity=".35" />
        <rect x="50" y="110" width="94" height="22" rx="8" fill="#ECFDF5" fillOpacity=".18" stroke="#D1FAE5" strokeOpacity=".35" />
        <g transform="translate(148 88)">
          <path d="M26 0v52M0 26h52" stroke="#A7F3D0" strokeWidth="12" strokeLinecap="round" />
          <path d="M26 0v52M0 26h52" stroke="#ECFDF5" strokeWidth="2.5" strokeLinecap="round" strokeOpacity=".55" />
        </g>
      </svg>
    </div>
  );
}
