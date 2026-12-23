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
import { T } from "@/lib/design";

const g = T.primary;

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
  const { places, ficheId: i, prev, go, pos, loading, refresh } = useApp();
  const p = places.find((x) => x.i === i) ?? places[0];
  const long = useLongLoading(loading);
  const show = useSkeletonGate(loading);
  if (show || !p) return <FicheSkeleton onBack={() => go(prev)} onRetry={refresh} long={long} />;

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

