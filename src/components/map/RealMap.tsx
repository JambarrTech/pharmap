"use client";

import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, CircleMarker, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import ItineraireLayer from "./ItineraireLayer";
import type { IndexedPlace } from "@/lib/types";
import type { LatLng } from "@/lib/utils";
import type { Itineraire, LatLng as RoutePoint } from "@/lib/itineraire";
import { KC, KD } from "@/lib/data";

type Props = {
  places: IndexedPlace[];
  selected: number | null;
  onSelect: (id: number) => void;
  userPos: LatLng | null;
  itin: Itineraire | null;
  depart: RoutePoint | null;
  tilesReady: boolean;
  showPins: boolean;
  tileRetry: number;
  recenterNonce: number;
  onTilesLoad: () => void;
  onTilesError: () => void;
};

const CENTER: [number, number] = [14.9507, -16.8187];

function pinIcon(color: string, edge: string, selected: boolean, index: number) {
  const w = selected ? 34 : 26;
  const h = selected ? 46 : 36;
  return L.divIcon({
    className: selected ? "pin-sel" : "",
    iconSize: [w, h],
    iconAnchor: [w / 2, h],
    popupAnchor: [0, -h + 4],
    html: `<svg class="pin-drop" width="${w}" height="${h}" viewBox="0 0 40 54" xmlns="http://www.w3.org/2000/svg" style="--i:${Math.min(index, 6)};display:block;filter:drop-shadow(0 3px 3px rgba(0,0,0,.35))">
      <path d="M20 54C20 54 38 36 38 20C38 9 30 0 20 0C10 0 2 9 2 20C2 36 20 54 20 54Z" fill="${edge}"/>
      <path d="M20 50C20 50 36 34 36 20C36 10.6 28.8 3 20 3C11.2 3 4 10.6 4 20C4 34 20 50 20 50Z" fill="${color}"/>
      <circle cx="20" cy="19" r="8" fill="rgba(255,255,255,.92)"/>
    </svg>`,
  });
}

function Recenter({ selected, places, locked, recenterNonce, userPos }: { selected: number | null; places: IndexedPlace[]; locked: boolean; recenterNonce: number; userPos: LatLng | null }) {
  const map = useMap();
  useEffect(() => {
    if (locked) return;
    const p = selected != null ? places.find((x) => x.i === selected) : null;
    if (p?.lat != null && p?.lng != null) {
      map.panTo([p.lat, p.lng], { animate: true });
      return;
    }
    const visible = places.filter((x) => x.lat != null && x.lng != null) as (IndexedPlace & { lat: number; lng: number })[];
    if (visible.length > 1) {
      const bounds = L.latLngBounds(visible.map((x) => [x.lat, x.lng] as [number, number]));
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 16, animate: true });
    } else if (visible.length === 1) {
      map.panTo([visible[0].lat, visible[0].lng], { animate: true });
    }
  }, [selected, places, map, locked]);

  useEffect(() => {
    if (recenterNonce === 0 || !userPos) return;
    map.panTo([userPos.lat, userPos.lng], { animate: true });
  }, [recenterNonce, userPos, map]);
  return null;
}

function InvalidateSize() {
  const map = useMap();
  useEffect(() => {
    const t = window.setTimeout(() => map.invalidateSize(), 50);
    return () => window.clearTimeout(t);
  }, [map]);
  return null;
}

export default function RealMap({ places, selected, onSelect, userPos, itin, depart, tilesReady, showPins, tileRetry, recenterNonce, onTilesLoad, onTilesError }: Props) {
  const visible = places.filter((p) => p.lat != null && p.lng != null) as (IndexedPlace & { lat: number; lng: number })[];

  return (
    <MapContainer
      center={userPos ? [userPos.lat, userPos.lng] : CENTER}
      zoom={15}
      scrollWheelZoom={true}
      zoomControl={false}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", zIndex: 0 }}
    >
      <TileLayer
        key={tileRetry}
        className={tilesReady ? "tiles-on" : ""}
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        eventHandlers={{ load: onTilesLoad, tileerror: onTilesError }}
      />
      <InvalidateSize />
      <Recenter selected={selected} places={places} locked={!!itin} recenterNonce={recenterNonce} userPos={userPos} />
      <ItineraireLayer itin={itin} depart={depart} />
      {userPos && (
        <>
          <CircleMarker center={[userPos.lat, userPos.lng]} radius={9} pathOptions={{ color: "#fff", weight: 3, fillColor: "#2F80ED", fillOpacity: 1 }} />
          <CircleMarker center={[userPos.lat, userPos.lng]} radius={28} pathOptions={{ color: "#2F80ED", weight: 1, fillColor: "#2F80ED", fillOpacity: 0.12 }} />
        </>
      )}
      {showPins &&
        visible.map((p, idx) => {
          const sel = p.i === selected;
          return (
            <Marker
              key={p.i}
              position={[p.lat, p.lng]}
              icon={pinIcon(KC[p.k], KD[p.k], sel, idx)}
              zIndexOffset={sel ? 1000 : 0}
              eventHandlers={{ click: () => onSelect(p.i) }}
            />
          );
        })}
    </MapContainer>
  );
}
