"use client";
import { useEffect, useRef } from "react";
import { CircleMarker, Polyline, useMap } from "react-leaflet";
import type { Polyline as LeafletPolyline } from "leaflet";
import type { Itineraire, LatLng } from "@/lib/itineraire";
import { HEX } from "@/lib/design";

function Tracer({ points }: { points: LatLng[] }) {
  const ref = useRef<LeafletPolyline>(null);
  useEffect(() => {
    const el = ref.current?.getElement() as SVGPathElement | null;
    if (!el) return;
    const len = el.getTotalLength();
    el.style.strokeDasharray = String(len);
    el.style.strokeDashoffset = String(len);
    el.getBoundingClientRect();
    el.style.transition = "stroke-dashoffset .6s var(--ease)";
    el.style.strokeDashoffset = "0";
    return () => {
      el.style.transition = "";
      el.style.strokeDasharray = "";
      el.style.strokeDashoffset = "";
    };
  }, [points]);
  return <Polyline ref={ref} positions={points} pathOptions={{ color: HEX.primary, weight: 5, lineCap: "round", lineJoin: "round" }} />;
}

export default function ItineraireLayer({ itin, depart }: { itin: Itineraire | null; depart: LatLng | null }) {
  const map = useMap();

  useEffect(() => {
    if (itin?.points.length) {
      map.fitBounds(itin.points, { paddingTopLeft: [24, 140], paddingBottomRight: [24, 300] });
    }
  }, [itin, map]);

  if (!itin) return null;
  return (
    <>
      <Tracer points={itin.points} />
      {depart && (
        <CircleMarker center={depart} radius={8} pathOptions={{ color: HEX.surface, weight: 3, fillColor: HEX.primary, fillOpacity: 1 }} />
      )}
    </>
  );
}
