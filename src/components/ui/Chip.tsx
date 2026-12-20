"use client";

import { useApp } from "../AppContext";
import { chipState } from "@/lib/utils";
import type { IndexedPlace } from "@/lib/types";

/** Pastille de statut : De garde / Ouvert / Fermé. */
export default function Chip({ place }: { place: IndexedPlace }) {
  const { G, H } = useApp();
  const { tone, text } = chipState(place, G, H);
  return <span className={`chip ${tone}`}>{text}</span>;
}
