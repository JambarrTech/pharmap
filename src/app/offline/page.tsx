"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { ageJours, CACHE_MAX_AGE_DAYS, isoLocal, loadCache, type Cache } from "@/lib/gardesCache";
import { Icon, PATH_PHONE } from "@/components/ui/icons";
import { tel } from "@/lib/utils";

const URGENCE = [
  { name: "SAMU", num: "1515" },
  { name: "Pompiers", num: "18" },
  { name: "Police", num: "17" },
] as const;

const card: CSSProperties = {
  background: "#FFFFFF",
  border: "1px solid #E4ECE8",
  borderRadius: 20,
  boxShadow: "0 3px 0 #D3E0D9,0 10px 14px -8px rgba(10,77,58,.2)",
};

export default function OfflinePage() {
  const [cache, setCache] = useState<Cache | null>(null);

  useEffect(() => {
    setCache(loadCache());
  }, []);

  const age = cache ? ageJours(cache.savedAt) : 0;
  const today = isoLocal();
  const gardeToday = cache?.gardes.find((g) => g.date === today);
  const todayStructure = cache?.structures.find((s) => s.i === gardeToday?.structureId);
  const stale = !!cache && (age >= CACHE_MAX_AGE_DAYS || !gardeToday || !todayStructure);
  const semaine = [...(cache?.gardes ?? [])]
    .filter((g) => cache?.structures.some((s) => s.i === g.structureId))
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="phone" id="offline-page" style={{ background: "#F5F8F6" }}>
      <main style={{ flex: 1, overflowY: "auto", padding: "26px 20px 40px" }}>
        <h1>Pas de connexion</h1>
        <p className="mu s14" style={{ margin: "6px 0 22px" }}>
          Voici ce qui reste disponible sur ton téléphone.
        </p>

        <div style={{ display: "grid", gap: 12 }}>
          {URGENCE.map((n) => (
            <a
              key={n.num}
              href={"tel:" + n.num}
              style={{
                ...card,
                height: 76,
                padding: "0 18px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                textDecoration: "none",
                color: "#0D1F18",
                fontFamily: "Manrope, sans-serif",
              }}
            >
              <span style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 16, fontWeight: 700 }}>
                <Icon color="#B82E1B" size={22}>
                  {PATH_PHONE}
                </Icon>
                {n.name}
              </span>
              <span style={{ fontSize: 36, fontWeight: 800, color: "#B82E1B", letterSpacing: "-1px", lineHeight: 1 }}>
                {n.num}
              </span>
            </a>
          ))}
        </div>

        {cache && (
          <>
            <h3>Pharmacie de garde d'aujourd'hui</h3>
            <div style={{ ...card, padding: 18 }}>
              {todayStructure ? (
                <>
                  <div style={{ fontSize: 18, fontWeight: 800, color: "#0D1F18", lineHeight: 1.25 }}>{todayStructure.n}</div>
                  <div className="mu s13" style={{ marginTop: 4 }}>
                    {todayStructure.q + ", Tivaouane"}
                  </div>
                  <a
                    className="btn p"
                    href={tel(todayStructure.t)}
                    style={{ height: 50, marginTop: 14, display: "flex", textDecoration: "none", gap: 8 }}
                  >
                    <Icon color="currentColor" size={18}>
                      {PATH_PHONE}
                    </Icon>
                    Appeler
                  </a>
                </>
              ) : (
                <div className="mu s14">Aucune garde enregistrée pour aujourd'hui.</div>
              )}
              <div className="mu s13" style={{ marginTop: 12 }}>
                {age <= 0 ? "Données enregistrées aujourd'hui" : `Données enregistrées il y a ${age} jour${age > 1 ? "s" : ""}`}
              </div>
              {stale && (
                <div
                  role="alert"
                  style={{ background: "#FFF4F1", color: "#A02614", borderRadius: 14, padding: "12px 14px", fontSize: 13, fontWeight: 600, lineHeight: 1.4, marginTop: 10 }}
                >
                  Ces informations peuvent ne plus être à jour. Appelle la pharmacie pour confirmer.
                </div>
              )}
            </div>

            <h3>Gardes de la semaine</h3>
            <div style={{ ...card, overflow: "hidden" }}>
              {semaine.map((g, i) => {
                const s = cache.structures.find((x) => x.i === g.structureId);
                if (!s) return null;
                const d = new Date(g.date + "T12:00:00").toLocaleDateString("fr-FR", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                });
                return (
                  <div
                    key={g.date}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 12,
                      padding: "14px 16px",
                      borderBottom: i < semaine.length - 1 ? "1px solid #E4ECE8" : "none",
                      fontSize: 14,
                    }}
                  >
                    <span style={{ fontWeight: 700, color: "#5B6B63", textTransform: "capitalize", flex: "none" }}>{d}</span>
                    <span style={{ fontWeight: 700, color: "#0D1F18", textAlign: "right", minWidth: 0 }}>{s.n}</span>
                  </div>
                );
              })}
            </div>
          </>
        )}

        <button
          type="button"
          className="btn s"
          onClick={() => window.location.reload()}
          style={{ width: "100%", height: 50, marginTop: 24, background: "#EAF6F0", color: "#0B7A53" }}
        >
          Réessayer
        </button>
      </main>
    </div>
  );
}
