"use client";

import type { ReactNode } from "react";
import { useApp } from "../AppContext";
import OfflineBanner from "../OfflineBanner";
import { FicheSkeleton } from "../ScreenSkeletons";
import { useLongLoading, useSkeletonGate } from "../Skeleton";
import ActionButtons from "../ui/ActionButtons";
import Chip from "../ui/Chip";
import { Icon, KIND_PATHS, PATH_CLOCK, PATH_PHONE, PATH_PIN } from "../ui/icons";
import { KL } from "@/lib/data";
import { hoursLabel, placeDistance } from "@/lib/utils";

const g = "#0B7A53";

function Row({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="kv">
      <span className="ico">
        <Icon color={g} size={20}>
          {icon}
        </Icon>
      </span>
      <div>
        <span>{label}</span>
        {value}
      </div>
    </div>
  );
}

export default function Fiche() {
  const { places, ficheId: i, prev, go, pos, loading, error, refresh } = useApp();
  const p = places.find((x) => x.i === i) ?? places[0];
  const long = useLongLoading(loading);
  const show = useSkeletonGate(loading);
  if ((show || loading) && !p) return <FicheSkeleton onBack={() => go(prev)} onRetry={refresh} long={long} />;
  if (!p) return <><button type="button" className="back" onClick={() => go(prev)}>← Retour</button><div className="sk-slow" role="alert" style={{marginTop:20}}><span>{error ?? "Fiche indisponible."}</span><button type="button" onClick={() => void refresh()}>Réessayer</button></div></>;

  return (
    <>
      <button type="button" className="back" onClick={() => go(prev)}>
        ‹ Retour
      </button>
      <OfflineBanner />
      <h1>{p.n}</h1>
      <div className="mu s14" style={{ marginTop: 4 }}>
        {`${KL[p.k]} · ${placeDistance(p, pos).text}`}
      </div>
      <Chip place={p} />
      <ActionButtons p={p} />
      <div className="group" style={{ marginTop: 20 }}>
        <Row icon={PATH_PIN} label="Adresse" value={p.q + ", Tivaouane"} />
        <Row icon={PATH_CLOCK} label="Horaires" value={hoursLabel(p)} />
        <Row icon={PATH_PHONE} label="Téléphone" value={p.t} />
        <Row icon={KIND_PATHS.ph} label="Services" value={p.s} />
      </div>
    </>
  );
}

