"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { useApp } from "../AppContext";
import ActionButtons from "../ui/ActionButtons";
import Chip from "../ui/Chip";
import { Icon, KIND_PATHS, PATH_SEARCH, PinSvg } from "../ui/icons";
import MapBackground from "../ui/MapBackground";
import { FILTER_CHIPS, KC, KD, KL, P } from "@/lib/data";
import { filterPlaces } from "@/lib/utils";

export default function MapScreen() {
  const { F, Q, S, G, setF, setQ, setS, openF } = useApp();

  // Le champ affiche ce que la personne tape ; Q est la version nettoyée (minuscules, sans espaces autour).
  const [text, setText] = useState(Q);

  const L = filterPlaces(F, Q, G);

  // Si le lieu sélectionné n’est plus dans la liste filtrée, on sélectionne le premier.
  const sel = L.some((p) => p.i === S) ? S : L.length ? L[0].i : S;
  useEffect(() => {
    if (sel !== S) setS(sel);
  }, [sel, S, setS]);

  const onSearch = (e: ChangeEvent<HTMLInputElement>) => {
    setText(e.target.value);
    setQ(e.target.value.trim().toLowerCase());
  };

  const p = P[sel];

  return (
    <>
      <MapBackground />

      <div id="pins">
        {L.map((pl) => (
          <button
            key={pl.i}
            className={"pin" + (pl.i === sel ? " sel" : "")}
            style={{ left: pl.x + "%", top: pl.y + "%" }}
            aria-label={pl.n}
            onClick={() => setS(pl.i)}
          >
            <PinSvg selected={pl.i === sel} face={KC[pl.k]} edge={KD[pl.k]} />
          </button>
        ))}
      </div>

      <div id="mtop">
        <label className="search">
          <span className="sbtn">
            <Icon color="#fff" size={18} strokeWidth={2} roundJoin={false}>
              {PATH_SEARCH}
            </Icon>
          </span>
          <input
            id="mq"
            type="text"
            placeholder="Rechercher sur la carte"
            aria-label="Rechercher sur la carte"
            value={text}
            onChange={onSearch}
          />
        </label>
        <div id="chips">
          {FILTER_CHIPS.map(([id, label]) => (
            <button
              key={id}
              className={F === id || (F === "ho" && id === "cs") ? "on" : ""}
              onClick={() => setF(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div id="sheet">
        {L.length ? (
          <>
            <div className="hd">
              <span className="ico3">
                <Icon color="#0B7A53" size={22}>
                  {KIND_PATHS[p.k]}
                </Icon>
              </span>
              <div className="ht">
                <b>{p.n}</b>
                <span className="mu s13">{`${KL[p.k]} · ${p.q} · ${p.d}`}</span>
              </div>
              <button onClick={() => openF(sel, "carte")}>Fiche ›</button>
            </div>
            <Chip i={sel} />
            <ActionButtons p={p} />
          </>
        ) : (
          <>
            <b style={{ fontSize: 18, fontWeight: 800 }}>Aucun résultat</b>
            <div className="mu s14" style={{ marginTop: 4 }}>
              Essaie un autre mot ou change de filtre.
            </div>
          </>
        )}
      </div>
    </>
  );
}
