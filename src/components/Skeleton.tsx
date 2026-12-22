"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

export function Skeleton({
  className = "",
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  return <div className={"sk" + (className ? " " + className : "")} style={style} aria-hidden="true" />;
}

export function SkeletonRow() {
  return (
    <div className="sk-row" aria-hidden="true">
      <div className="sk-badge" />
      <div className="sk-col">
        <div className="sk sk-t1" />
        <div className="sk sk-t2" />
      </div>
      <div className="sk sk-act" />
    </div>
  );
}

export function LoadingRegion({
  children,
  id,
  className,
  style,
  label = "Chargement…",
}: {
  children: ReactNode;
  id?: string;
  className?: string;
  style?: CSSProperties;
  label?: string;
}) {
  return (
    <div id={id} className={className} style={style} aria-busy="true">
      <span className="sr-only" role="status">
        {label}
      </span>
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

export function useSkeletonGate(loading: boolean, delay = 150, min = 300) {
  const [show, setShow] = useState(false);
  const shownAt = useRef<number | null>(null);

  useEffect(() => {
    if (loading) {
      const id = window.setTimeout(() => {
        shownAt.current = Date.now();
        setShow(true);
      }, delay);
      return () => window.clearTimeout(id);
    }
    if (shownAt.current != null) {
      const remain = Math.max(0, min - (Date.now() - shownAt.current));
      const id = window.setTimeout(() => {
        setShow(false);
        shownAt.current = null;
      }, remain);
      return () => window.clearTimeout(id);
    }
    setShow(false);
  }, [loading, delay, min]);

  return show;
}
