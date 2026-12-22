"use client";
import { useState } from "react";
import { Skeleton } from "./Skeleton";
import { formatDistance, formatDuree, lienGoogleMaps, type Etape, type Itineraire, type LatLng, type Mode } from "@/lib/itineraire";

type Props = {
  nom: string;
  etat: "chargement" | "ok" | "erreur";
  mode: Mode;
  itin: Itineraire | null;
  erreur: { message: string } | null;
  destination: LatLng | null;
  onMode: (m: Mode) => void;
  onRetry: () => void;
  onClose: () => void;
};

export default function ItineraryPanel({ nom, etat, mode, itin, erreur, destination, onMode, onRetry, onClose }: Props) {
  const [etapes, setEtapes] = useState(false);
  const gmaps = destination ? lienGoogleMaps(destination, mode) : "#";

  return (
    <div id="sheet" className="route-sheet anim-sheet">
      <div className="hd">
        <h2>{nom}</h2>
        <button type="button" className="linkfiche" onClick={onClose}>
          Fermer
        </button>
      </div>

      <div role="group" aria-label="Mode de déplacement" className="route-modes">
        {(["foot", "car"] as Mode[]).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => onMode(m)}
            className={"route-mode" + (mode === m ? " on" : "")}
          >
            {m === "foot" ? "À pied" : "Voiture"}
          </button>
        ))}
      </div>

      {etat === "chargement" && (
        <div role="status" aria-busy="true">
          <span className="tw-sr-only">Calcul du trajet…</span>
          <p className="route-msg">Calcul du trajet…</p>
          <Skeleton style={{ width: "58%", height: 22, marginTop: 16 }} />
        </div>
      )}

      {etat === "erreur" && (
        <div className="route-msg">
          <p role="alert" className="route-err">{erreur?.message}</p>
          <div className="btns">
            <button type="button" className="btn p" onClick={onRetry}>
              Réessayer
            </button>
            <a className="btn s" href={gmaps} target="_blank" rel="noopener noreferrer">
              Google Maps
            </a>
          </div>
        </div>
      )}

      {etat === "ok" && itin && (
        <>
          <p className="route-sum">
            {formatDuree(itin.duration)} · {formatDistance(itin.distance)}
          </p>
          <button type="button" aria-expanded={etapes} onClick={() => setEtapes((v) => !v)} className="route-toggle">
            {etapes ? "Masquer les étapes" : "Voir les étapes"}
          </button>
          {etapes && (
            <ol className="route-steps">
              {itin.steps.map((s: Etape, i: number) => (
                <li key={i} className="route-step">
                  <span>{s.text}</span>
                  <span className="route-step-d">{formatDistance(s.distance)}</span>
                </li>
              ))}
            </ol>
          )}
          <a href={gmaps} target="_blank" rel="noopener noreferrer" className="route-gmaps">
            Ouvrir dans Google Maps
          </a>
        </>
      )}
    </div>
  );
}
