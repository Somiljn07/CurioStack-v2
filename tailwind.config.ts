import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bg:       "var(--bg)",
        surface:  "var(--surface)",
        raised:   "var(--raised)",
        border1:  "var(--border)",
        border2:  "var(--border-2)",
        ink:      "var(--ink)",
        muted:    "var(--muted)",
        faint:    "var(--faint)",
        accent:   "var(--accent)",
        "accent2":"var(--accent-2)",
        danger:   "var(--danger)",
      },
      fontFamily: {
        serif: ["'Instrument Serif'", "Georgia", "serif"],
        sans:  ["'Inter'", "system-ui", "sans-serif"],
        mono:  ["'JetBrains Mono'", "monospace"],
      },
      maxWidth: { content: "680px" },
      animation: {
        rise:       "rise 0.5s cubic-bezier(0.4,0,0.2,1) both",
        "fade-in":  "fadeIn 0.4s ease both",
        "slide-down":"slideDown 0.2s ease both",
        spin:       "spin 0.75s linear infinite",
      },
      keyframes: {
        rise: {
          "0%":   { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fadeIn: {
          "0%":   { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideDown: {
          "0%":   { opacity: "0", transform: "translateY(-8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
    },
  },
  plugins: [],
};
export default config;
