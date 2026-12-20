"use client";

import { useEffect } from "react";

/** Enregistre le service worker (production uniquement) pour l’installation et le mode hors-ligne. */
export default function RegisterSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      /* l’app fonctionne aussi sans service worker */
    });
  }, []);
  return null;
}
