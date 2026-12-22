"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

export function Skeleton({
  className = "",
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  return <span className={"sk" + (className ? " " + className : "")} style={style} aria-hidden="true" />;
}

export function LoadingRegion({
  children,
  className,
  style,
  label = "Chargement…",
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  label?: string;
}) {
  return (
    <div className={"sk-fade" + (className ? " " + className : "")} style={style} aria-busy="true" role="status">
      <span className="tw-sr-only">{label}</span>
      {children}
    </div>
  );
}

export function SkeletonRetry({ onRetry }: { onRetry?: () => void }) {
  return (
    <div className="sk-slow" role="status">
      <span>Le chargement est long.</span>
      {onRetry && (
        <button type="button" onClick={onRetry}>
          Réessayer
        </button>
      )}
    </div>
  );
}

export function useLongLoading(loading: boolean, delay = 8000) {
  const [long, setLong] = useState(false);

  useEffect(() => {
    if (!loading) {
      setLong(false);
      return;
    }
    const id = window.setTimeout(() => setLong(true), delay);
    return () => window.clearTimeout(id);
  }, [loading, delay]);

  return long;
}
