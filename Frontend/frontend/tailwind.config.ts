import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Void / surfaces — deeper, more refined
        void: {
          DEFAULT: "#03050a",
          deep: "#02040a",
          shell: "#04070e",
          panel: "#070b14",
          elevated: "#0b1220",
          edge: "#152033",
          line: "#1c2a44",
        },
        // Cyan pulse — primary signal accent
        pulse: {
          DEFAULT: "#00f2fe",
          dim: "#00b8c4",
          deep: "#007a85",
          ghost: "#003a40",
        },
        // Live — pale electric green for active streams
        live: {
          DEFAULT: "#7df9c2",
          dim: "#4ddd9a",
          deep: "#1d6b4d",
        },
        // Amber/copper warn — jammer (refined, not yellow)
        warn: {
          DEFAULT: "#ffb454",
          dim: "#cc8b00",
          deep: "#5a3d00",
        },
        // Crimson alert — firewall/hostile only
        alert: {
          DEFAULT: "#ff3b6b",
          dim: "#c9002f",
          deep: "#5a0019",
        },
        // Green online — status ok (kept for backwards compat, used sparingly)
        online: {
          DEFAULT: "#7df9c2",
          dim: "#4ddd9a",
        },
        // Ink — text hierarchy, slightly cooler
        ink: {
          50: "#f4f7fb",
          100: "#dde6f2",
          200: "#a8b8d2",
          300: "#7387a8",
          400: "#4d6383",
          500: "#374863",
          600: "#243150",
        },
      },
      fontFamily: {
        hero: ["var(--font-hero)", "ui-sans-serif", "system-ui"],
        display: ["var(--font-display)", "ui-sans-serif", "system-ui"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      letterSpacing: {
        wider: "0.06em",
        widest: "0.12em",
        widestest: "0.18em",
        ultrawide: "0.32em",
      },
      boxShadow: {
        "pulse-glow": "inset 0 0 0 1px rgba(0, 242, 254, 0.45)",
        "pulse-rim": "inset 0 0 0 1px rgba(0, 242, 254, 0.25)",
        "alert-glow": "inset 0 0 0 1px rgba(255, 0, 60, 0.6)",
        "panel": "0 1px 0 0 rgba(255, 255, 255, 0.02)",
        "lift": "0 24px 60px -20px rgba(0, 242, 254, 0.18), 0 8px 30px -12px rgba(0, 0, 0, 0.55)",
      },
      backgroundImage: {
        "grid-fine":
          "linear-gradient(rgba(168,184,210,0.022) 1px, transparent 1px), linear-gradient(90deg, rgba(168,184,210,0.022) 1px, transparent 1px)",
        "grid-bold":
          "linear-gradient(rgba(168,184,210,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(168,184,210,0.035) 1px, transparent 1px)",
        "radial-pulse":
          "radial-gradient(ellipse 60% 40% at 0% 0%, rgba(0, 242, 254, 0.025), transparent 60%)",
        "panel-sheen":
          "linear-gradient(135deg, rgba(125, 249, 194, 0.02) 0%, transparent 35%, transparent 65%, rgba(0, 242, 254, 0.02) 100%)",
      },
      backgroundSize: {
        "grid-32": "32px 32px",
        "grid-64": "64px 64px",
      },
      keyframes: {
        "alert-flash": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.55" },
        },
        "alert-pulse-ring": {
          "0%": { transform: "scale(1)", opacity: "0.6" },
          "100%": { transform: "scale(1.6)", opacity: "0" },
        },
        "pulse-soft": {
          "0%, 100%": { opacity: "0.55" },
          "50%": { opacity: "1" },
        },
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "data-tick": {
          "0%": { opacity: "0", transform: "translateX(-4px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        "sweep-orbit": {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
        "scan-line": {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(100%)" },
        },
        "shimmer": {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        "shake": {
          "0%, 100%": { transform: "translateX(0)" },
          "10%, 30%, 50%, 70%, 90%": { transform: "translateX(-4px)" },
          "20%, 40%, 60%, 80%": { transform: "translateX(4px)" },
        },
      },
      animation: {
        "alert-flash": "alert-flash 0.6s cubic-bezier(0.4,0,0.6,1) infinite",
        "alert-pulse-ring":
          "alert-pulse-ring 1.4s cubic-bezier(0.16, 1, 0.3, 1) infinite",
        "pulse-soft": "pulse-soft 2.4s ease-in-out infinite",
        "fade-up": "fade-up 0.4s cubic-bezier(0.16, 1, 0.3, 1) both",
        "data-tick": "data-tick 0.3s cubic-bezier(0.16, 1, 0.3, 1) both",
        "sweep-orbit": "sweep-orbit 6s linear infinite",
        "scan-line": "scan-line 5s linear infinite",
        "shimmer": "shimmer 3s linear infinite",
        "shake": "shake 0.4s cubic-bezier(0.36, 0.07, 0.19, 0.97) both",
      },
    },
  },
  plugins: [],
};
export default config;
