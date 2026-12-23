"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Onboarding from "./Onboarding";
import { ONBOARDING_KEY } from "@/lib/onboarding";
import { HomeSkeleton } from "./ScreenSkeletons";

function Splash() {
  return (
    <div className="phone" aria-busy="true" aria-label="Chargement">
      <section className="scr on">
        <HomeSkeleton />
      </section>
      <div className="navbg" aria-hidden="true" />
    </div>
  );
}

export default function FirstRunGate({ children }: { children: React.ReactNode }) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const forceIntro = searchParams.get("intro") === "1";
  const [showIntro, setShowIntro] = useState<boolean | null>(null);

  useEffect(() => {
    if (forceIntro) {
      setShowIntro(true);
      return;
    }
    try {
      const v = localStorage.getItem(ONBOARDING_KEY);
      setShowIntro(v !== "done" && v !== "1");
    } catch {
      setShowIntro(true);
    }
  }, [forceIntro]);

  useEffect(() => {
    if (showIntro === false) document.documentElement.dataset.onboard = "done";
  }, [showIntro]);

  // Ne jamais afficher l'onboarding sur les autres routes.
  if (pathname !== "/") return <>{children}</>;

  if (showIntro === null) return <Splash />;
  if (showIntro) return <Onboarding onDone={() => setShowIntro(false)} />;
  return <>{children}</>;
}
