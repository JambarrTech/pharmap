"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { getOnboardingCopy, ONBOARDING_KEY, type OnboardingCopy } from "@/lib/onboarding";

export default function Onboarding({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const [copy, setCopy] = useState<OnboardingCopy>(() => getOnboardingCopy("fr"));
  const slides = copy.slides;
  const total = slides.length;
  const trackRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const [index, setIndex] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    setCopy(getOnboardingCopy(document.documentElement.lang || navigator.language));
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduceMotion(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  const announce = copy.slideLabel(index + 1, total, slides[index]?.titre.join(" ") ?? "");

  const syncIndex = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const w = track.clientWidth || 1;
    const next = Math.max(0, Math.min(total - 1, Math.round(track.scrollLeft / w)));
    setIndex((prev) => (prev === next ? prev : next));
  }, [total]);

  const onScroll = useCallback(() => {
    if (rafRef.current != null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      syncIndex();
    });
  }, [syncIndex]);

  useEffect(() => () => {
    if (rafRef.current != null) window.cancelAnimationFrame(rafRef.current);
  }, []);

  const goTo = useCallback(
    (i: number) => {
      const track = trackRef.current;
      if (!track) return;
      const clamped = Math.max(0, Math.min(total - 1, i));
      track.scrollTo({ left: clamped * track.clientWidth, behavior: reduceMotion ? "auto" : "smooth" });
      setIndex(clamped);
    },
    [reduceMotion, total],
  );

  const finish = useCallback(() => {
    try {
      localStorage.setItem(ONBOARDING_KEY, "done");
    } catch {
      /* stockage indisponible */
    }
    document.documentElement.dataset.onboard = "done";
    setLeaving(true);
    window.setTimeout(() => {
      router.replace("/");
      onDone();
    }, reduceMotion ? 0 : 250);
  }, [onDone, reduceMotion, router]);

  const onNext = useCallback(() => {
    if (index >= total - 1) finish();
    else goTo(index + 1);
  }, [finish, goTo, index, total]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        if (index < total - 1) goTo(index + 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (index > 0) goTo(index - 1);
      } else if (e.key === "Escape") {
        e.preventDefault();
        finish();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [finish, goTo, index, total]);

  return (
    <div className={"ob-root" + (leaving ? " ob-leaving" : "")} role="dialog" aria-label="Introduction">
      <div className="ob-bg" aria-hidden="true">
        <span className="ob-circle ob-circle-a" />
        <span className="ob-circle ob-circle-b" />
      </div>

      <button
        type="button"
        className={"ob-skip" + (index === total - 1 ? " ob-skip-hidden" : "")}
        onClick={finish}
        tabIndex={index === total - 1 ? -1 : 0}
        aria-hidden={index === total - 1}
      >
        {copy.skip}
      </button>

      <div className="ob-track" ref={trackRef} onScroll={onScroll} aria-label="Écrans d'introduction">
        {slides.map((s, i) => {
          const active = i === index;
          return (
            <section
              key={s.image}
              className="ob-slide"
              role="group"
              aria-roledescription="diapositive"
              aria-label={`${i + 1} sur ${total}`}
              aria-hidden={!active}
              inert={!active}
            >
              <div className="ob-visual">
                <div className="ob-visual-inner">
                  <Image
                    src={s.image}
                    alt={s.alt}
                    fill
                    priority={i === 0}
                    loading={i === 0 ? "eager" : "lazy"}
                    sizes="(max-width: 430px) 100vw, 430px"
                    className="ob-image"
                  />
                </div>
              </div>
              <div className="ob-sheet">
                <h2 className="ob-title">
                  {s.titre.map((line, li) => (
                    <span key={li} className="ob-line">
                      {line}
                    </span>
                  ))}
                </h2>
                <p className="ob-text">{s.texte.join(" ")}</p>
                <div className="ob-dots" aria-hidden="true">
                  {slides.map((_, di) => (
                    <span key={di} className={"ob-dot" + (di === index ? " on" : "")} />
                  ))}
                </div>
                <button type="button" className="ob-main" onClick={onNext} tabIndex={active ? 0 : -1}>
                  {s.bouton}
                </button>
              </div>
            </section>
          );
        })}
      </div>

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
    </div>
  );
}
