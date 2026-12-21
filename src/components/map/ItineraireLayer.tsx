"use client";
import { useEffect } from "react";
import { CircleMarker, Polyline, useMap } from "react-leaflet";
import type { Itineraire, LatLng } from "@/lib/itineraire";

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
      <Polyline positions={itin.points} pathOptions={{ color: "#0B7A53", weight: 5, lineCap: "round", lineJoin: "round" }} />
      {depart && (
        <CircleMarker center={depart} radius={8} pathOptions={{ color: "#fff", weight: 3, fillColor: "#1A73E8", fillOpacity: 1 }} />
      )}
    </>
  );
}
