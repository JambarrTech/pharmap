"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Cross,
  MapPin,
  Megaphone,
  ShieldCheck,
} from "lucide-react";
import { dakarDateKey, dayLabelIso } from "@/lib/time";
import { useAdminData } from "./AdminData";
import { AlertBox, BannerArt, EmptyState, PageHead } from "./admin-ui";

function dayParts(iso: string) {
  const d = new Date(`${iso}T12:00:00Z`);
  return {
    num: d.getUTCDate(),
    month: d.toLocaleDateString("fr-FR", { timeZone: "UTC", month: "short" }).replace(".", ""),
  };
}

export default function AdminOverview() {
  const { places, announcements, gardes, loading, error, refresh } = useAdminData();

  const activePlaces = useMemo(() => places.filter((p) => p.active !== false), [places]);
  const pharmacies = useMemo(() => activePlaces.filter((p) => p.k === "ph"), [activePlaces]);
  const activeAnnouncements = useMemo(() => announcements.filter((a) => a.active !== false), [announcements]);
  const today = dakarDateKey();
  const todayGarde = gardes.find((g) => g.date === today);
  const missing = gardes.filter((g) => !g.placeName).length;

  const stats = [
    {
      label: "Lieux actifs",
      value: String(activePlaces.length),
      small: false,
      sub: `${places.length} lieu(x) au total`,
      icon: MapPin,
      tone: "green",
      badge: null,
    },
    {
      label: "Pharmacies actives",
      value: String(pharmacies.length),
      small: false,
      sub: "Disponibles pour la garde",
      icon: Cross,
      tone: "blue",
      badge: null,
    },
    {
      label: "Annonces actives",
      value: String(activeAnnouncements.length),
      small: false,
      sub: `${announcements.length} annonce(s) au total`,
      icon: Megaphone,
      tone: "violet",
      badge: null,
    },
    {
      label: "Garde du jour",
      value: todayGarde?.placeName ?? "Non définie",
      small: Boolean(todayGarde?.placeName),
      sub: todayGarde?.placeName ? "Pharmacie de garde aujourd’hui" : "Aucune garde définie",
      icon: ShieldCheck,
      tone: "amber",
      badge: todayGarde?.placeName ? { text: "Définie", cls: "ok" } : { text: "Manquante", cls: "no" },
    },
  ] as const;

  return (
    <>
      <PageHead
        title="Tableau de bord"
        subtitle="Gestion complète des gardes, lieux, annonces et accès PHARMAP."
        actions={
          <Link href="/admin/gardes" className="adm-btn adm-btn-primary">
            <CalendarDays size={17} aria-hidden="true" />
            <span>Planifier une garde</span>
          </Link>
        }
      />

      {error && (
        <AlertBox tone="no">
          {error} <button type="button" className="adm-btn-link" onClick={() => void refresh()}>Réessayer</button>
        </AlertBox>
      )}

      <section className="adm-banner">
        <div className="adm-banner-copy">
          <span className="adm-banner-kicker"><ShieldCheck size={14} aria-hidden="true" /> Espace d’administration</span>
          <h2>Bonjour Admin !</h2>
          <p>Voici un aperçu de l’activité de votre plateforme Pharmap.</p>
        </div>
        <BannerArt />
      </section>

      <section className="adm-grid adm-grid-4" aria-label="Indicateurs clés" style={{ marginBottom: 18 }}>
        {loading && !places.length
          ? Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="adm-stat"><div className="adm-skeleton" style={{ width: 44, height: 44 }} /><div className="adm-skeleton" style={{ width: "60%", height: 13, marginTop: 18 }} /><div className="adm-skeleton" style={{ width: "40%", height: 30, marginTop: 12 }} /></div>
            ))
          : stats.map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.label} className="adm-stat">
                  <div className="adm-stat-top">
                    <span className={"adm-stat-icon " + s.tone}><Icon size={21} strokeWidth={2.1} aria-hidden="true" /></span>
                    {s.badge && <span className={"adm-badge " + s.badge.cls}>{s.badge.text}</span>}
                  </div>
                  <div className="adm-stat-label">{s.label}</div>
                  <div className={"adm-stat-value" + (s.small ? " small" : "")}>{s.value}</div>
                  <div className="adm-stat-sub">{s.sub}</div>
                </div>
              );
            })}
      </section>

      {missing > 0 && (
        <AlertBox tone="no">
          {missing} jour(s) sans garde sur les 7 prochains jours.{" "}
          <Link href="/admin/gardes" className="adm-btn-link" style={{ color: "inherit", textDecoration: "underline" }}>Planifier maintenant</Link>
        </AlertBox>
      )}

      <section className="adm-grid adm-grid-2">
        <div className="adm-card">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title"><CalendarDays size={18} aria-hidden="true" /> Gardes des 7 prochains jours</h2>
              <p className="adm-card-desc">Planning officiel basé sur Dakar (UTC+0).</p>
            </div>
            <Link href="/admin/gardes" className="adm-btn-link">Voir tout <ArrowRight size={15} aria-hidden="true" /></Link>
          </div>
          {loading && !gardes.length ? (
            <div className="adm-stack" style={{ gap: 10 }}>
              {Array.from({ length: 5 }, (_, i) => <div key={i} className="adm-skeleton" style={{ height: 54 }} />)}
            </div>
          ) : gardes.length ? (
            <div className="adm-list">
              {gardes.map((g, i) => {
                const p = dayParts(g.date);
                return (
                  <div key={g.date} className="adm-list-item">
                    <span className="adm-day-box" aria-hidden="true"><b>{p.num}</b><small>{p.month}</small></span>
                    <div className="adm-item-main">
                      <div className="adm-item-title">
                        <span style={{ textTransform: "capitalize" }}>{dayLabelIso(g.date)}</span>
                        {i === 0 && <span className="adm-badge info plain">Aujourd’hui</span>}
                      </div>
                      <div className="adm-item-sub">{g.placeName ?? "Aucune pharmacie assignée"}</div>
                    </div>
                    <span className={"adm-badge " + (g.placeName ? "ok" : "no")}>{g.placeName ? "Définie" : "Manquante"}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState title="Aucune garde chargée" text="Vérifiez la connexion puis actualisez les données." />
          )}
        </div>

        <div className="adm-card">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">Accès rapide</h2>
              <p className="adm-card-desc">Les actions les plus fréquentes, à portée de clic.</p>
            </div>
            <Link href="/admin/statistiques" className="adm-btn-link">Statistiques <ArrowRight size={15} aria-hidden="true" /></Link>
          </div>
          <div className="adm-stack" style={{ gap: 12 }}>
            <Link href="/admin/gardes" className="adm-quick">
              <span className="adm-quick-icon"><CalendarDays size={21} aria-hidden="true" /></span>
              <div className="adm-quick-body">
                <div className="adm-quick-title">Planifier les gardes</div>
                <div className="adm-quick-desc">Assigner une pharmacie à chaque jour des 7 prochains jours.</div>
              </div>
              <ArrowRight size={18} className="adm-quick-arrow" aria-hidden="true" />
            </Link>
            <Link href="/admin/lieux" className="adm-quick">
              <span className="adm-quick-icon"><MapPin size={21} aria-hidden="true" /></span>
              <div className="adm-quick-body">
                <div className="adm-quick-title">Gérer les lieux</div>
                <div className="adm-quick-desc">Ajouter ou mettre à jour une pharmacie, centre de santé ou hôpital.</div>
              </div>
              <ArrowRight size={18} className="adm-quick-arrow" aria-hidden="true" />
            </Link>
            <Link href="/admin/annonces" className="adm-quick">
              <span className="adm-quick-icon"><Megaphone size={21} aria-hidden="true" /></span>
              <div className="adm-quick-body">
                <div className="adm-quick-title">Publier une annonce</div>
                <div className="adm-quick-desc">Vaccination, dépistage, don du sang et informations officielles.</div>
              </div>
              <ArrowRight size={18} className="adm-quick-arrow" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
