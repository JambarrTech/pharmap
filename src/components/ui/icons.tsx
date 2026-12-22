import type { ReactNode } from "react";
import type { AnnouncementIcon, Kind } from "@/lib/types";

/** Gabarit des pictogrammes (grille 24, trait arrondi) — équivalent de ic() dans la maquette. */
export function Icon({
  children,
  color,
  size = 22,
  strokeWidth = 1.9,
  roundJoin = true,
}: {
  children: ReactNode;
  color: string;
  size?: number;
  strokeWidth?: number;
  roundJoin?: boolean;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin={roundJoin ? "round" : undefined}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

/* ---------- Tracés ---------- */

export const KIND_PATHS: Record<Kind, ReactNode> = {
  ph: <path d="M12 5v14M5 12h14" />,
  cs: (
    <>
      <path d="M3 11l9-8 9 8v10H3z" />
      <path d="M12 10v6M9 13h6" />
    </>
  ),
  ho: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M12 8v6M9 11h6" />
    </>
  ),
};

export const PATH_HOME = <path d="M3 11l9-8 9 8v10H3z" />;

export const PATH_PIN = (
  <>
    <path d="M12 22s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12z" />
    <circle cx="12" cy="10" r="2.5" />
  </>
);

export const PATH_CALENDAR = (
  <>
    <rect x="4" y="5" width="16" height="16" rx="2" />
    <path d="M4 10h16M9 3v4M15 3v4" />
  </>
);

export const PATH_SEARCH = (
  <>
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-4-4" />
  </>
);

export const PATH_PHONE = (
  <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
);

export const PATH_DIRECTIONS = <path d="M3 11l18-8-8 18-2-8z" />;

export const PATH_CLOCK = (
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </>
);

export const URGENCE_PATHS: Record<string, ReactNode> = {
  SAMU: (
    <>
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
      <path d="M12 9v5M9.5 11.5h5" />
    </>
  ),
  Pompiers: <path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z" />,
  Police: <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />,
};

export const ANNOUNCEMENT_PATHS: Record<AnnouncementIcon, ReactNode> = {
  shield: (
    <>
      <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
      <path d="M9 12l2 2 4-4" />
    </>
  ),
  flask: (
    <>
      <path d="M10 3h4M11 3v6l-5 9a2 2 0 0 0 2 3h8a2 2 0 0 0 2-3l-5-9V3" />
      <path d="M8.5 15h7" />
    </>
  ),
  drop: (
    <>
      <path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" />
      <path d="M12 11v5M9.5 13.5h5" />
    </>
  ),
};

/* ---------- Illustrations ---------- */

/** Mascotte d’Awa : bulle de discussion avec une croix de pharmacie. */
export function Awa({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path
        transform="translate(0 2.5)"
        d="M10 8h28a6 6 0 0 1 6 6v15a6 6 0 0 1-6 6H23l-9 7v-7h-4a6 6 0 0 1-6-6V14a6 6 0 0 1 6-6z"
        fill="#0A6B49"
      />
      <path
        d="M10 8h28a6 6 0 0 1 6 6v15a6 6 0 0 1-6 6H23l-9 7v-7h-4a6 6 0 0 1-6-6V14a6 6 0 0 1 6-6z"
        fill="#12A56C"
      />
      <rect x="21" y="13" width="6" height="17" rx="2" fill="#fff" />
      <rect x="15.5" y="18.5" width="17" height="6" rx="2" fill="#fff" />
    </svg>
  );
}

/** Logo PharMap : épingle verte avec croix blanche. */
export function LogoMark() {
  return (
    <svg width="24" height="29" viewBox="0 0 120 144" aria-hidden="true">
      <path d="M60 0C27 0 0 26 0 58c0 40 60 86 60 86s60-46 60-86C120 26 93 0 60 0z" fill="#0FA66B" />
      <rect x="49" y="28" width="22" height="60" rx="6" fill="#fff" />
      <rect x="30" y="47" width="60" height="22" rx="6" fill="#fff" />
    </svg>
  );
}

/** Croix 3D décorative de la carte « de garde ». */
export function HeroCross({ className = "" }: { className?: string }) {
  return (
    <svg className={"x" + (className ? " " + className : "")} width="104" height="104" viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <path id="cr" d="M65 20H135V65H180V135H135V180H65V135H20V65H65Z" />
        <linearGradient id="gf" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6BF0A8" />
          <stop offset="1" stopColor="#14A36A" />
        </linearGradient>
      </defs>
      <g fill="#06382A">
        <use href="#cr" transform="translate(12 -12)" />
        <use href="#cr" transform="translate(10 -10)" />
        <use href="#cr" transform="translate(8 -8)" />
        <use href="#cr" transform="translate(6 -6)" />
        <use href="#cr" transform="translate(4 -4)" />
        <use href="#cr" transform="translate(2 -2)" />
      </g>
      <use href="#cr" fill="url(#gf)" />
      <path d="M65 20H135V65H65Z" fill="#fff" opacity=".2" />
    </svg>
  );
}

/** Épingle de la carte (sélectionnée = plus grande, verte foncée). */
const PIN = "M0 0C-12 0 -20 8 -20 18c0 14 20 32 20 32s20-18 20-32C20 8 12 0 0 0z";

export function PinSvg({ selected, face, edge }: { selected: boolean; face: string; edge: string }) {
  const c = selected ? "#0A4D3A" : face;
  const d = selected ? "#06382A" : edge;
  return (
    <svg width="38" height="52" viewBox="-22 0 44 56" aria-hidden="true">
      <ellipse cy="53" rx={selected ? 12 : 9} ry="3" fill="rgba(10,40,30,.28)" />
      <path transform="translate(0 3)" d={PIN} fill={d} />
      <path d={PIN} fill={c} />
      <path d="M-13 12C-12 6 -6 2 0 2" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="2.5" strokeLinecap="round" />
      <circle cy="18" r="7" fill="#fff" />
      <circle cy="18" r="3" fill={c} />
    </svg>
  );
}
