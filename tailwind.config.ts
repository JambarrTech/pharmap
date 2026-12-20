import type { Config } from "tailwindcss";

/**
 * Tailwind est branché sur les mêmes jetons que la maquette (:root dans globals.css).
 * - `preflight: false` : on ne réinitialise rien, pour que le rendu reste identique à la maquette.
 * - `prefix: "tw-"` : les utilitaires ne peuvent jamais entrer en conflit avec les classes
 *   historiques de la maquette (.btn, .chip, .hero, .group…). Ex. : `tw-flex tw-gap-2 tw-text-pm-green`.
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  prefix: "tw-",
  corePlugins: { preflight: false },
  theme: {
    extend: {
      colors: {
        pm: {
          green: "#0B7A53",
          forest: "#0A4D3A",
          mint: "#EAF6F0",
          ink: "#0D1F18",
          muted: "#5B6B63",
          line: "#E4ECE8",
          bg: "#F5F8F6",
          red: "#B82E1B",
        },
      },
      fontFamily: {
        sans: ["var(--font-manrope)", "Manrope", "Arial", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
