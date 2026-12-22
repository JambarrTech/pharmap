"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";

export const ONBOARDING_KEY = "pharmap:onboarding:v1";

const SLIDES = [
  {
    src: "/screens/ecran-1.png",
    alt: "La pharmacie de garde, tout de suite. Trouve la pharmacie ouverte, de jour comme de nuit.",
    next: true,
    skip: true,
  },
  {
    src: "/screens/ecran-2.png",
    alt: "Tout est sur la carte. Repère les pharmacies et les structures de santé autour de toi.",
    next: true,
    skip: true,
  },
  {
    src: "/screens/ecran-3.png",
    alt: "Les urgences en un geste. Appelle le SAMU, les pompiers ou la police en un geste.",
    next: false,
    skip: false,
  },
] as const;

const BTN: React.CSSProperties = {
  position: "absolute",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  background: "transparent",
  border: 0,
  padding: 0,
  margin: 0,
  cursor: "pointer",
  appearance: "none",
  WebkitAppearance: "none",
  fontFamily: "Manrope, sans-serif",
  fontWeight: 800,
  color: "#FFFFFF",
  textAlign: "center",
  boxSizing: "border-box",
};
const PASS: React.CSSProperties = { ...BTN, left: "76.9%", top: "4%", width: "17.9%", height: "5.2%", fontSize: 15, fontWeight: 700 };
const MAIN: React.CSSProperties = { ...BTN, left: "7.2%", top: "85.7%", width: "85.6%", height: "6.6%", fontSize: 20 };

export default function Onboarding({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0);
  const startX = useRef<number | null>(null);

  const finish = useCallback(() => {
    try {
      localStorage.setItem(ONBOARDING_KEY, "1");
    } catch {
      /* stockage indisponible */
    }
    document.documentElement.dataset.onboard = "done";
    onDone();
  }, [onDone]);

  const next = useCallback(() => {
    if (i < SLIDES.length - 1) setI(i + 1);
    else finish();
  }, [i, finish]);

  const prev = useCallback(() => {
    if (i > 0) setI(i - 1);
  }, [i]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev]);

  return (
    <div
      className="phone onb"
      onTouchStart={(e) => {
        startX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (startX.current == null) return;
        const dx = (e.changedTouches[0]?.clientX ?? startX.current) - startX.current;
        startX.current = null;
        if (dx <= -40) next();
        else if (dx >= 40) prev();
      }}
    >
      <div className="onb-track" style={{ transform: `translateX(-${i * 100}%)` }}>
        {SLIDES.map((s, k) => (
          <div key={s.src} className={"onb-slide" + (k === i ? " on" : "")} aria-hidden={k !== i}>
            <Image
              src={s.src}
              alt={s.alt}
              fill
              priority={k === 0}
              sizes="(max-width: 440px) 100vw, 390px"
              style={{ objectFit: "cover", objectPosition: "center" }}
            />
            {s.skip && (
              <button type="button" style={PASS} aria-label="Passer l'introduction" tabIndex={k === i ? 0 : -1} onClick={finish}>
                Passer
              </button>
            )}
            <button
              type="button"
              style={MAIN}
              aria-label={s.next ? "Suivant" : "Commencer"}
              tabIndex={k === i ? 0 : -1}
              onClick={next}
            >
              {s.next ? "Suivant" : "Commencer"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
