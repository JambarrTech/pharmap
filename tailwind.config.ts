import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  prefix: "tw-",
  corePlugins: { preflight: false },
  theme: {
    extend: {
      colors: {
        pm: {
          green: "var(--emerald)",
          forest: "var(--deep)",
          vivid: "var(--primary)",
          mint: "var(--mint)",
          ink: "var(--ink)",
          muted: "var(--muted)",
          soft: "var(--muted)",
          line: "var(--border)",
          bg: "var(--bg)",
          red: "var(--danger)",
          amber: "var(--amber)",
          "header-from": "var(--mint)",
          "header-to": "var(--bg)",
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
