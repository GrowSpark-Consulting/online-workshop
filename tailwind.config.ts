import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: { DEFAULT: "1rem", sm: "1.5rem", lg: "2rem" }, screens: { "2xl": "1200px" } },
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        ink: {
          950: "#050814",
          900: "#0A0F24",
          800: "#111833",
          700: "#1B2447",
        },
        brand: {
          50: "#ECFDF5",
          100: "#D1FAE5",
          300: "#6EE7B7",
          400: "#34D399",
          500: "#10B981",
          600: "#059669",
          700: "#047857",
        },
        accent: {
          400: "#38BDF8",
          500: "#0EA5E9",
        },
      },
      boxShadow: {
        card: "0 1px 2px rgba(10,15,36,0.04), 0 8px 24px -12px rgba(10,15,36,0.12)",
        lift: "0 2px 4px rgba(10,15,36,0.06), 0 20px 40px -16px rgba(10,15,36,0.22)",
      },
      keyframes: {
        "glow-pulse": {
          "0%, 100%": { boxShadow: "0 0 0 0 rgba(16,185,129,0.45), 0 10px 30px -8px rgba(16,185,129,0.55)" },
          "50%": { boxShadow: "0 0 0 8px rgba(16,185,129,0), 0 14px 40px -6px rgba(16,185,129,0.75)" },
        },
        "border-spin": { to: { "--angle": "360deg" } },
        float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-6px)" } },
        "draw-line": { from: { strokeDashoffset: "600" }, to: { strokeDashoffset: "0" } },
      },
      animation: {
        "glow-pulse": "glow-pulse 2.8s ease-in-out infinite",
        float: "float 6s ease-in-out infinite",
        "draw-line": "draw-line 2.2s ease-out forwards",
      },
    },
  },
  plugins: [],
};

export default config;
