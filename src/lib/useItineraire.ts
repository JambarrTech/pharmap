"use client";
import { useCallback, useRef, useState } from "react";
import { fetchItineraire, getPosition, ItineraireError, type Itineraire, type LatLng, type Mode } from "./itineraire";

export type Etat = "repos" | "chargement" | "ok" | "erreur";

export function useItineraire() {
  const [etat, setEtat] = useState<Etat>("repos");
  const [mode, setMode] = useState<Mode>("foot");
  const [itin, setItin] = useState<Itineraire | null>(null);
  const [depart, setDepart] = useState<LatLng | null>(null);
  const [erreur, setErreur] = useState<ItineraireError | null>(null);
  const dest = useRef<LatLng | null>(null);
  const reqId = useRef(0);

  const calculer = useCallback(async (d: LatLng, m: Mode, from?: LatLng | null) => {
    const id = ++reqId.current;
    setEtat("chargement");
    setErreur(null);
    try {
      const dep = from ?? (await getPosition());
      const r = await fetchItineraire(dep, d, m);
      if (id !== reqId.current) return;
      setDepart(dep);
      setItin(r);
      setEtat("ok");
    } catch (e) {
      if (id !== reqId.current) return;
      setErreur(e instanceof ItineraireError ? e : new ItineraireError("indisponible", "Le trajet est indisponible pour le moment."));
      setEtat("erreur");
    }
  }, []);

  const lancer = useCallback((d: LatLng, from?: LatLng | null) => { dest.current = d; return calculer(d, mode, from ?? depart); }, [calculer, mode, depart]);
  const changerMode = useCallback((m: Mode) => { setMode(m); if (dest.current) calculer(dest.current, m, depart); }, [calculer, depart]);
  const reessayer = useCallback(() => { if (dest.current) calculer(dest.current, mode); }, [calculer, mode]);
  const actualiser = useCallback((from: LatLng) => { if (dest.current) return calculer(dest.current, mode, from); }, [calculer, mode]);
  const fermer = useCallback(() => { reqId.current++; dest.current = null; setItin(null); setDepart(null); setErreur(null); setEtat("repos"); }, []);

  return { etat, mode, itin, depart, erreur, destination: dest.current, lancer, changerMode, reessayer, actualiser, fermer };
}
