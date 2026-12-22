"use client";

import { useEffect, useState } from "react";
import { useApp } from "./AppContext";

export default function OfflineBanner() {
  const { cachedAt } = useApp();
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

  if (!off) return null;

  return (
    <div id="offline-banner" className="offline-banner" role="status">
      Hors connexion · données du{" "}
      {cachedAt
        ? new Date(cachedAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })
        : "aujourd'hui"}
    </div>
  );
}
