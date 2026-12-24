# PharMap (PWA)

Pharmacies de garde, centres de santÃ©, hÃ´pital et numÃ©ros dâ€™urgence Ã  Tivaouane.
Conversion fidÃ¨le de `pharmap-maquette-3d-v24.html` en **Next.js 15 (App Router) + React 19 + TypeScript + Tailwind**.

## DÃ©marrer

```bash
npm install
npm run dev          # http://localhost:3000
npm run typecheck
npm run build && npm start   # version de production (le service worker nâ€™est actif quâ€™ici)
```

Pour tester lâ€™installation / le hors-ligne : `npm run build && npm start`, puis ouvrir lâ€™app sur mobile (ou Chrome > Installer).

## Organisation

```
src/
  app/
    layout.tsx        police Manrope (next/font), mÃ©tadonnÃ©es PWA, enregistrement du service worker
    page.tsx
    globals.css       CSS de la maquette recopiÃ© tel quel (lignes 9 Ã  294 du fichier source)
  components/
    PharMapApp.tsx    Ã©tat global + navigation (Ã©quivalent de go() / openF() de la maquette)
    AppContext.tsx    contexte partagÃ© par les Ã©crans
    NavBar.tsx
    screens/          Home, MapScreen, Gardes, Urgences, Fiche, Admin, Agent (Awa)
    ui/               icÃ´nes/illustrations SVG, pastille de statut, boutons Appeler/ItinÃ©raire, fond de carte
  lib/
    data.ts           lieux, annonces, suggestions (donnÃ©es dâ€™exemple de la maquette)
    utils.ts          liens tel:/maps, statut Ouvert/FermÃ©, filtre de la carte, rÃ©ponses dâ€™Awa
    types.ts
public/
  manifest.webmanifest, sw.js, icons/
```

## Choix Ã  connaÃ®tre

- **CSS** : le CSS de la maquette est conservÃ© tel quel (il contient ~15 blocs qui se surchargent ; le rÃ©Ã©crire en classes utilitaires aurait fait dÃ©river le rendu). Tailwind est installÃ© et branchÃ© sur les mÃªmes couleurs, avec `preflight` dÃ©sactivÃ© et le prÃ©fixe `tw-` (ex. `tw-flex tw-text-pm-green`) pour les futurs Ã©crans, sans conflit avec les classes existantes.
- **Carte** : le fond SVG stylisÃ© de la maquette est repris tel quel ; les Ã©pingles sont positionnÃ©es en % (`x`, `y` dans `data.ts`). Le passage Ã  MapLibre (vraies coordonnÃ©es) est la prochaine Ã©tape.
- **DonnÃ©es** : tout est encore en dur dans `src/lib/data.ts`. Les textes Â« Maquette : â€¦ Â» et Â« DÃ©monstration : â€¦ Â» sont ceux de la maquette, Ã  retirer quand le backend sera branchÃ©.
- **Awa** : les rÃ©ponses par mots-clÃ©s sont dans `reply()` (`src/lib/utils.ts`), prÃªtes Ã  Ãªtre remplacÃ©es par un appel serveur.
