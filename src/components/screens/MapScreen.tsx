"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { useApp } from "../AppContext";
import ActionButtons from "../ui/ActionButtons";
import Chip from "../ui/Chip";
import { Icon, KIND_PATHS, PATH_SEARCH, PinSvg } from "../ui/icons";
import MapBackground from "../ui/MapBackground";
import { FILTER_CHIPS, KC, KD, KL } from "@/lib/data";
import { filterPlaces } from "@/lib/utils";

export default function MapScreen() {
  const { places, F, Q, S, G, setF, setQ, setS, openF } = useApp();
  const [text, setText] = useState(Q);
  const L = filterPlaces(places, F, Q, G);
  const sel = L.some((p) => p.i === S) ? S : L.length ? L[0].i : S;
  useEffect(() => {
    if (sel !== S) setS(sel);
  }, [sel, S, setS]);

  const onSearch = (e: ChangeEvent<HTMLInputElement>) => {
    setText(e.target.value);
    setQ(e.target.value.trim().toLowerCase());
  };

  const p = places.find((x) => x.i === sel) ?? L[0];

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
          <input id="mq" type="text" aria-label="Rechercher sur la carte" placeholder="Pharmacie, quartier…" value={text} onChange={onSearch} />
        </label>
        <div className="chips">
          {FILTER_CHIPS.map(([val, label]) => (
            <button key={val} className={"chipf" + (F === val ? " on" : "")} onClick={() => setF(val)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {p && (
        <div id="sheet">
          <div className="sh">
            <div>
              <h2>{p.n}</h2>
              <div className="meta">{`${KL[p.k]} · ${p.q} · ${p.d}`}</div>
            </div>
            <button className="btn s small" onClick={() => openF(p.i, "carte")}>
              Fiche ›
            </button>
          </div>
          <Chip place={p} />
          <ActionButtons p={p} />
        </div>
      )}
    </>
  );
}
