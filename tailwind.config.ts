import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        nova: {
          bg: "#04060f",
          panel: "rgba(12,18,36,0.55)",
          border: "rgba(120,180,255,0.25)",
          cyan: "#22e7ff",
          violet: "#9b5cff",
          plasma: "#ff7a3d",
          ember: "#ff3d6e",
          ice: "#79c8ff",
        },
      },
      fontFamily: {
        // Sans / display: clean Inter for UI labels, buttons, small caps text
        display: ["'Inter'", "system-ui", "-apple-system", "sans-serif"],
        sans: ["'Inter'", "system-ui", "-apple-system", "sans-serif"],
        // Title: Nasalization-style sci-fi face for the wordmark + big section titles
        title: ["'Nasalization'", "'Audiowide'", "'Inter'", "sans-serif"],
        mono: ["'JetBrains Mono'", "ui-monospace", "monospace"],
      },
      boxShadow: {
        glow: "0 0 30px rgba(34,231,255,0.35), inset 0 0 30px rgba(155,92,255,0.15)",
        plasma: "0 0 80px rgba(255,122,61,0.45)",
      },
      backdropBlur: {
        xs: "2px",
      },
      animation: {
        floaty: "floaty 8s ease-in-out infinite",
        spinSlow: "spin 30s linear infinite",
        pulseGlow: "pulseGlow 3s ease-in-out infinite",
      },
      keyframes: {
        floaty: {
          "0%,100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-12px)" },
        },
        pulseGlow: {
          "0%,100%": { opacity: "0.85", filter: "drop-shadow(0 0 12px #22e7ff)" },
          "50%": { opacity: "1", filter: "drop-shadow(0 0 30px #9b5cff)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
