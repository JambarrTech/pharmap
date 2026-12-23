/**
 * Fond de carte stylisé de Tivaouane (SVG repris à l’identique de la maquette).
 * Les épingles (voir MapScreen) sont positionnées en % par-dessus ce fond.
 */
import { T } from "@/lib/design";

export default function MapBackground() {
  return (
    <svg id="map" viewBox="0 0 390 766" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Carte stylisée de Tivaouane">
      <rect width="390" height="766" fill={T.background}/>
      <rect x="250" y="115" width="160" height="140" rx="30" fill={T.border}/>
      <rect x="250" y="110" width="160" height="140" rx="30" fill={T.mint}/>
      <circle cx="300" cy="153" r="7" fill={T.border}/>
      <circle cx="300" cy="150" r="7" fill={T.mint}/>
      <circle cx="340" cy="178" r="7" fill={T.border}/>
      <circle cx="340" cy="175" r="7" fill={T.mint}/>
      <circle cx="372" cy="143" r="7" fill={T.border}/>
      <circle cx="372" cy="140" r="7" fill={T.mint}/>
      <circle cx="318" cy="209" r="7" fill={T.border}/>
      <circle cx="318" cy="206" r="7" fill={T.mint}/>
      <circle cx="280" cy="183" r="7" fill={T.border}/>
      <circle cx="280" cy="180" r="7" fill={T.mint}/>
      <rect x="-20" y="475" width="140" height="110" rx="30" fill={T.border}/>
      <rect x="-20" y="470" width="140" height="110" rx="30" fill={T.mint}/>
      <circle cx="30" cy="513" r="7" fill={T.border}/>
      <circle cx="30" cy="510" r="7" fill={T.mint}/>
      <circle cx="70" cy="543" r="7" fill={T.border}/>
      <circle cx="70" cy="540" r="7" fill={T.mint}/>
      <circle cx="96" cy="503" r="7" fill={T.border}/>
      <circle cx="96" cy="500" r="7" fill={T.mint}/>
      <circle cx="20" cy="558" r="7" fill={T.border}/>
      <circle cx="20" cy="555" r="7" fill={T.mint}/>
      <path d="M-10 686C100 646 220 716 410 666V800H-10Z" fill={T.tonal}/>
      <path d="M-10 690C100 650 220 720 410 670V800H-10Z" fill={T.mint}/>
      <rect x="18" y="105" width="78" height="50" rx="10" fill={T.border}/>
      <rect x="18" y="100" width="78" height="50" rx="10" fill={T.surface}/>
      <rect x="24" y="106" width="66" height="38" rx="6" fill={T.tonal}/>
      <rect x="18" y="173" width="78" height="62" rx="10" fill={T.border}/>
      <rect x="18" y="168" width="78" height="62" rx="10" fill={T.surface}/>
      <rect x="24" y="174" width="66" height="50" rx="6" fill={T.tonal}/>
      <rect x="152" y="107" width="82" height="58" rx="10" fill={T.border}/>
      <rect x="152" y="102" width="82" height="58" rx="10" fill={T.surface}/>
      <rect x="158" y="108" width="70" height="46" rx="6" fill={T.tonal}/>
      <rect x="152" y="189" width="92" height="46" rx="10" fill={T.border}/>
      <rect x="152" y="184" width="92" height="46" rx="10" fill={T.surface}/>
      <rect x="158" y="190" width="80" height="34" rx="6" fill={T.tonal}/>
      <rect x="18" y="341" width="74" height="58" rx="10" fill={T.border}/>
      <rect x="18" y="336" width="74" height="58" rx="10" fill={T.surface}/>
      <rect x="24" y="342" width="62" height="46" rx="6" fill={T.tonal}/>
      <rect x="18" y="413" width="70" height="40" rx="10" fill={T.border}/>
      <rect x="18" y="408" width="70" height="40" rx="10" fill={T.surface}/>
      <rect x="24" y="414" width="58" height="28" rx="6" fill={T.tonal}/>
      <rect x="178" y="341" width="76" height="52" rx="10" fill={T.border}/>
      <rect x="178" y="336" width="76" height="52" rx="10" fill={T.surface}/>
      <rect x="184" y="342" width="64" height="40" rx="6" fill={T.tonal}/>
      <rect x="330" y="341" width="50" height="62" rx="10" fill={T.border}/>
      <rect x="330" y="336" width="50" height="62" rx="10" fill={T.surface}/>
      <rect x="336" y="342" width="38" height="50" rx="6" fill={T.tonal}/>
      <rect x="330" y="499" width="52" height="44" rx="10" fill={T.border}/>
      <rect x="330" y="494" width="52" height="44" rx="10" fill={T.surface}/>
      <rect x="336" y="500" width="40" height="32" rx="6" fill={T.tonal}/>
      <rect x="196" y="505" width="64" height="52" rx="10" fill={T.border}/>
      <rect x="196" y="500" width="64" height="52" rx="10" fill={T.surface}/>
      <rect x="202" y="506" width="52" height="40" rx="6" fill={T.tonal}/>
      <g fill="none" stroke={T.border} strokeLinecap="round">
        <path d="M-10 280C80 260 160 320 250 300S380 280 410 290" strokeWidth="21"/>
        <path d="M120 80C130 190 100 280 140 390S150 590 170 800" strokeWidth="21"/>
        <path d="M-10 440C100 430 220 480 410 460" strokeWidth="15"/>
        <path d="M270 80C260 200 300 330 280 460S300 640 320 800" strokeWidth="15"/>
        <path d="M-10 590C90 570 200 630 410 600" strokeWidth="13"/>
      </g>
      <g fill="none" stroke={T.surface} strokeLinecap="round">
        <path d="M-10 280C80 260 160 320 250 300S380 280 410 290" strokeWidth="16"/>
        <path d="M120 80C130 190 100 280 140 390S150 590 170 800" strokeWidth="16"/>
        <path d="M-10 440C100 430 220 480 410 460" strokeWidth="10"/>
        <path d="M270 80C260 200 300 330 280 460S300 640 320 800" strokeWidth="10"/>
        <path d="M-10 590C90 570 200 630 410 600" strokeWidth="8"/>
      </g>
    </svg>
  );
}
