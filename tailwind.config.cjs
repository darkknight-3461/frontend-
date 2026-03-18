/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: "hsl(var(--card))",
        "card-foreground": "hsl(var(--card-foreground))",
        popover: "hsl(var(--popover))",
        "popover-foreground": "hsl(var(--popover-foreground))",
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        muted: "hsl(var(--muted))",
        "muted-foreground": "hsl(var(--muted-foreground))",
        ring: "hsl(var(--ring))",
        sidebar: "hsl(var(--sidebar))",
        crimson: { DEFAULT: "var(--crimson)", dim: "var(--crimson-dim)" },
        jet: "var(--jet)",
        ash: "var(--ash)",
        slate: "var(--slate)",
        zinc: "var(--zinc)",
        chalk: "var(--chalk)",
        cloud: "var(--cloud)",
        mist: "var(--mist)",
        smoke: "var(--smoke)",
      },
      fontFamily: {
        display: ["Syne", "sans-serif"],
        body: ["DM Sans", "sans-serif"],
        mono: ["DM Mono", "monospace"],
        logo: ["Leckerli One", "cursive"],
      },
      borderRadius: {
        lg: "0.75rem",
        xl: "1rem",
        "2xl": "1.25rem",
      },
      keyframes: {
        "accordion-down": {
          from: { height: 0 },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: 0 },
        },
        "pulse-crimson": {
          "0%, 100%": { opacity: "1", boxShadow: "0 0 0 0 rgba(200, 16, 46, 0.4)" },
          "50%": { opacity: "0.8", boxShadow: "0 0 0 6px rgba(200, 16, 46, 0)" }
        },
        "slide-up": {
          "from": { opacity: "0", transform: "translateY(8px)" },
          "to": { opacity: "1", transform: "translateY(0)" }
        },
        "todo-enter": {
          "from": { opacity: "0", transform: "translateX(-6px)" },
          "to": { opacity: "1", transform: "translateX(0)" }
        }
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "pulse-crimson": "pulse-crimson 2s ease-in-out infinite",
        "slide-up": "slide-up 0.25s ease-out",
        "todo-enter": "todo-enter 0.2s ease-out both"
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

