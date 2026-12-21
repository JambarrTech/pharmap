"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import dynamic from "next/dynamic";
import { useApp } from "../AppContext";
import ActionButtons from "../ui/ActionButtons";
import Chip from "../ui/Chip";
import { Icon, PATH_SEARCH } from "../ui/icons";
import { FILTER_CHIPS, KL } from "@/lib/data";
import { filterPlaces, placeDistance } from "@/lib/utils";

const RealMap = dynamic(() => import("../map/RealMap"), { ssr: false });

export default function MapScreen() {
  const { places, F, Q, S, G, pos, setF, setQ, setS, openF } = useApp();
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
      <RealMap places={L} selected={sel} onSelect={setS} userPos={pos} />

      <div id="mtop">
        <label className="search">
          <span className="sbtn">
            <Icon color="#fff" size={18} strokeWidth={2} roundJoin={false}>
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
              onClick={() => setF(val)}
            >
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
              <div className="meta">{`${KL[p.k]} · ${p.q} · ${placeDistance(p, pos).text}`}</div>
            </div>
            <button type="button" className="btn s small" onClick={() => openF(p.i, "carte")}>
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

