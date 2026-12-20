# PharMap (PWA)

Pharmacies de garde, centres de santé, hôpital et numéros d’urgence à Tivaouane.
Conversion fidèle de `pharmap-maquette-3d-v24.html` en **Next.js 15 (App Router) + React 19 + TypeScript + Tailwind**.

## Démarrer

```bash
npm install
npm run dev          # http://localhost:3000
npm run typecheck
npm run build && npm start   # version de production (le service worker n’est actif qu’ici)
```

Pour tester l’installation / le hors-ligne : `npm run build && npm start`, puis ouvrir l’app sur mobile (ou Chrome > Installer).

## Organisation

```
src/
  app/
    layout.tsx        police Manrope (next/font), métadonnées PWA, enregistrement du service worker
    page.tsx
    globals.css       CSS de la maquette recopié tel quel (lignes 9 à 294 du fichier source)
  components/
    PharMapApp.tsx    état global + navigation (équivalent de go() / openF() de la maquette)
    AppContext.tsx    contexte partagé par les écrans
    NavBar.tsx
    screens/          Home, MapScreen, Gardes, Urgences, Fiche, Admin, Agent (Awa)
    ui/               icônes/illustrations SVG, pastille de statut, boutons Appeler/Itinéraire, fond de carte
  lib/
    data.ts           lieux, annonces, suggestions (données d’exemple de la maquette)
    utils.ts          liens tel:/maps, statut Ouvert/Fermé, filtre de la carte, réponses d’Awa
    types.ts
public/
  manifest.webmanifest, sw.js, icons/
```

## Choix à connaître

- **CSS** : le CSS de la maquette est conservé tel quel (il contient ~15 blocs qui se surchargent ; le réécrire en classes utilitaires aurait fait dériver le rendu). Tailwind est installé et branché sur les mêmes couleurs, avec `preflight` désactivé et le préfixe `tw-` (ex. `tw-flex tw-text-pm-green`) pour les futurs écrans, sans conflit avec les classes existantes.
- **Carte** : le fond SVG stylisé de la maquette est repris tel quel ; les épingles sont positionnées en % (`x`, `y` dans `data.ts`). Le passage à MapLibre (vraies coordonnées) est la prochaine étape.
- **Données** : tout est encore en dur dans `src/lib/data.ts`. Les textes « Maquette : … » et « Démonstration : … » sont ceux de la maquette, à retirer quand le backend sera branché.
- **Awa** : les réponses par mots-clés sont dans `reply()` (`src/lib/utils.ts`), prêtes à être remplacées par un appel serveur.
