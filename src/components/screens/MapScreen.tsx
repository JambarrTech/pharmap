"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import dynamic from "next/dynamic";
import { useApp } from "../AppContext";
import OfflineBanner from "../OfflineBanner";
import { MapSkeleton } from "../ScreenSkeletons";
import ActionButtons from "../ui/ActionButtons";
import Chip from "../ui/Chip";
import ItineraryPanel from "../ItineraryPanel";
import MapBackground from "../ui/MapBackground";
import { Icon, PATH_SEARCH } from "../ui/icons";
import { FILTER_CHIPS, KL } from "@/lib/data";
import { distanceMeters, filterPlaces } from "@/lib/utils";
import { useItineraire } from "@/lib/useItineraire";
import { T } from "@/lib/design";

function fmtDist(m: number): string {
  if (m < 1000) return Math.round(m) + " m";
  return (m / 1000).toFixed(1).replace(".", ",") + " km";
}

const RealMap = dynamic(() => import("./MapView"), { ssr: false, loading: () => <MapSkeleton /> });

type SheetProps = {
  p: any;
  pos: any;
  openF: (id: number, from: any) => void;
  onDirections: () => void;
};

function Sheet({ p, pos, openF, onDirections }: SheetProps) {
  const m = pos && p.lat != null && p.lng != null ? distanceMeters(pos, { lat: p.lat, lng: p.lng }) : null;
  const dist = m != null && m <= 30000 ? fmtDist(m) : "";
  const kind = KL[p.k as keyof typeof KL];
  const meta = dist ? `${kind} · ${p.q} · ${dist}` : `${kind} · ${p.q}`;
  return (
    <div id="sheet" className="anim-sheet">
      <div className="hd">
        <h2>{p.n}</h2>
        <button type="button" className="linkfiche" onClick={() => openF(p.i, "carte")}>
          Fiche &rsaquo;
        </button>
      </div>
      <div className="meta" title={meta}>{meta}</div>
      <Chip place={p} />
      <ActionButtons p={p} onDirections={onDirections} />
    </div>
  );
}

export default function MapScreen() {
  const { places, F, Q, S, G, pos, setF, setQ, setS, openF } = useApp();
  const [text, setText] = useState(Q);
  const L = filterPlaces(places, F, Q, G);
  const sel = L.some((p) => p.i === S) ? S : L.length ? L[0].i : S;
  const it = useItineraire();
  const { fermer } = it;
  useEffect(() => {
    if (sel !== S) setS(sel);
  }, [sel, S, setS]);
  useEffect(() => {
    fermer();
  }, [S, fermer]);

  const onSearch = (e: ChangeEvent<HTMLInputElement>) => {
    setText(e.target.value);
    setQ(e.target.value.trim().toLowerCase());
  };

  const p = places.find((x) => x.i === sel) ?? L[0];

  const lastRouteFrom = useRef<import("@/lib/itineraire").LatLng | null>(null);
  useEffect(() => {
    if (it.etat !== "ok" || !pos || !it.destination) return;
    const from: [number, number] = [pos.lat, pos.lng];
    const prev = lastRouteFrom.current;
    if (!prev) {
      lastRouteFrom.current = from;
      return;
    }
    const moved = distanceMeters({ lat: prev[0], lng: prev[1] }, { lat: from[0], lng: from[1] });
    if (moved >= 60) {
      lastRouteFrom.current = from;
      void it.actualiser(from);
    }
  }, [pos, it.etat, it.destination, it.actualiser]);
  useEffect(() => {
    if (it.etat === "repos") lastRouteFrom.current = null;
  }, [it.etat]);

  const [tilesReady, setTilesReady] = useState(false);
  const [tilesFailed, setTilesFailed] = useState(false);
  const [tileRetry, setTileRetry] = useState(0);
  const tileErrors = useRef(0);

  const onTilesLoad = useCallback(() => {
    tileErrors.current = 0;
    setTilesFailed(false);
    setTilesReady(true);
  }, []);

  const onTilesError = useCallback(() => {
    tileErrors.current += 1;
    if (tileErrors.current >= 3) setTilesFailed(true);
  }, []);

  const retryTiles = useCallback(() => {
    tileErrors.current = 0;
    setTilesFailed(false);
    setTilesReady(false);
    setTileRetry((k) => k + 1);
  }, []);

  useEffect(() => {
    if (tilesReady || tilesFailed) return;
    const id = window.setTimeout(() => setTilesFailed(true), 8000);
    return () => window.clearTimeout(id);
  }, [tilesReady, tilesFailed, tileRetry]);

  const selectPlace = (id: number) => {
    if (id !== sel) it.fermer();
    setS(id);
  };

  const canRoute = p?.lat != null && p?.lng != null;
  const chromeReady = tilesReady || tilesFailed;

  return (
    <>
      <MapBackground />
      <div className={"sk-map-veil" + (chromeReady ? " off" : "")} aria-hidden="true" />
      <RealMap
        places={L}
        selected={sel}
        onSelect={selectPlace}
        userPos={pos}
        itin={it.itin}
        depart={it.depart}
        tilesReady={tilesReady}
        showPins={tilesReady}
        tileRetry={tileRetry}
        onTilesLoad={onTilesLoad}
        onTilesError={onTilesError}
      />
      {!chromeReady && <MapSkeleton veil={false} sheetOnly />}
      {tilesFailed && (
        <div id="map-error" role="alert">
          <p>La carte ne se charge pas. Vérifie ta connexion.</p>
          <button type="button" onClick={retryTiles}>
            Réessayer
          </button>
        </div>
      )}
      {chromeReady && (
      <div id="mtop">
        <label className="search">
          <span className="sbtn">
            <Icon color={T.surface} size={18} strokeWidth={2} roundJoin={false}>
              {PATH_SEARCH}
            </Icon>
          </span>
          <input id="mq" type="text" aria-label="Rechercher sur la carte" placeholder="Rechercher sur la carte" value={text} onChange={onSearch} />
        </label>
        <div className="chips">
          {FILTER_CHIPS.map(([val, label]) => (
            <button
              key={val}
              type="button"
              className={"chipf" + (F === val ? " on" : "")}
              aria-pressed={F === val}
              disabled={!chromeReady}
              onClick={() => setF(val)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      )}
      {chromeReady && <OfflineBanner />}

      {p && it.etat === "repos" && (
        <Sheet
          key={p.i}
          p={p}
          pos={pos}
          openF={openF}
          onDirections={() => {
            if (p.lat != null && p.lng != null) it.lancer([p.lat, p.lng]);
          }}
        />
      )}

      {p && it.etat !== "repos" && (
        <ItineraryPanel
          key={p.i}
          nom={p.n}
          etat={it.etat}
          mode={it.mode}
          itin={it.itin}
          erreur={it.erreur}
          destination={it.destination}
          onMode={it.changerMode}
          onRetry={it.reessayer}
          onClose={it.fermer}
        />
      )}
    </>
  );
}
