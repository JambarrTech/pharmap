"use client";

import { useEffect, useState } from "react";
import { useApp } from "./AppContext";
import { ageJours, CACHE_MAX_AGE_DAYS } from "@/lib/gardesCache";

export default function OfflineBanner() {
  const { cachedAt, offline } = useApp();
  const [off, setOff] = useState(false);

  useEffect(() => {
    if (typeof navigator === "undefined") return;
    const sync = () => setOff(!navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  const isOff = off || offline;
  const stale = cachedAt ? ageJours(cachedAt) >= CACHE_MAX_AGE_DAYS : false;
  if (!isOff && !stale) return null;

  return (
    <div id="offline-banner" className="offline-banner" role="status">
      {isOff
        ? (stale
            ? "Hors connexion · données périmées, vérifie les gardes par téléphone"
            : "Hors connexion · données du " + (cachedAt ? new Date(cachedAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : "aujourd'hui"))
        : "Données périmées · la garde du jour peut ne plus être confirmée"}
    </div>
  );
}
