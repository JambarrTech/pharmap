"use client";

import { useEffect, useState } from "react";

// Reduced motion check via window.matchMedia
const isReducedMotion = () => window?.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;

export function Skeleton({ className, speed = 1400 }: { className?: string; speed?: number }) {
  const [animating, setAnimating] = useState(true);

  useEffect(() => {
    if (isReducedMotion()) {
      setAnimating(false);
    }
  }, []);

  const generateStyle = (): React.CSSProperties => {
    return {
      background:
        "linear-gradient(90deg, #E4EEE8 0%, #F1F7F3 50%, #E4EEE8 100%)",
      backgroundSize: "200% 100%",
      animation: `shimmer ${speed / 1000}s infinite`,
      borderRadius:
        className?.includes("rounded-lg") || className?.includes("rounded-t")
          ? "8px"
          : 0,
    };
  };

  useEffect(() => {
    if (!isReducedMotion()) {
      setAnimating(true);
    }
  }, []);

  return <span className={className} style={generateStyle()} aria-hidden="true" />;
}

export function useSkeletonLoading(hasData: boolean) {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (hasData) {
      const timer = setTimeout(() => setIsLoading(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [hasData]);

  return isLoading;
}