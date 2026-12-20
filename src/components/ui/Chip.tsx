"use client";

import { useApp } from "../AppContext";
import { chipState } from "@/lib/utils";

/** Pastille de statut : De garde / Ouvert / Fermé. */
export default function Chip({ i }: { i: number }) {
  const { G, H } = useApp();
  const { tone, text } = chipState(i, G, H);
  return <span className={`chip ${tone}`}>{text}</span>;
}
