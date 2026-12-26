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
          green: "var(--g)",
          forest: "var(--fo)",
          vivid: "#14A36A",
          mint: "var(--mint)",
          ink: "var(--ink)",
          muted: "var(--mu)",
          soft: "#4A5A52",
          line: "var(--line)",
          bg: "var(--bg)",
          red: "var(--rd)",
          "header-from": "#D9F0E3",
          "header-to": "#EAF6F0",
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
