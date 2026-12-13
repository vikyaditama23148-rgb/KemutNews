/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    "./src/app/**/*.{js,jsx}",
    "./src/components/**/*.{js,jsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "1.25rem",
    },
    extend: {
      colors: {
        ink: {
          DEFAULT: "rgb(var(--brand-ink) / <alpha-value>)",
          soft: "rgb(var(--ink-soft) / <alpha-value>)",
          line: "rgb(var(--cream-line) / <alpha-value>)",
        },
        gold: {
          light: "#F0CF65",
          DEFAULT: "#D4AF37",
          deep: "#C9A227",
          bright: "#E0B83F",
        },
        cream: {
          DEFAULT: "rgb(var(--cream) / <alpha-value>)",
          soft: "rgb(var(--cream-soft) / <alpha-value>)",
          line: "rgb(var(--cream-line) / <alpha-value>)",
        },
        stone: {
          light: "rgb(var(--stone-light) / <alpha-value>)",
          DEFAULT: "rgb(var(--stone) / <alpha-value>)",
          dark: "rgb(var(--stone-dark) / <alpha-value>)",
        },
        // Editorial Broadsheet palette with light/dark CSS variable support
        brand: {
          primary: "rgb(var(--brand-primary) / <alpha-value>)",
          primaryContainer: "rgb(var(--brand-primary-container) / <alpha-value>)",
          onPrimary: "#ffffff",
          onPrimaryContainer: "rgb(var(--brand-on-primary-container) / <alpha-value>)",
          secondary: "rgb(var(--brand-secondary) / <alpha-value>)",
          tertiary: "rgb(var(--brand-tertiary) / <alpha-value>)",
          tertiaryContainer: "rgb(var(--brand-tertiary-container) / <alpha-value>)",
          ink: "rgb(var(--brand-ink) / <alpha-value>)",
          inkVariant: "rgb(var(--brand-ink-variant) / <alpha-value>)",
          surface: "rgb(var(--brand-surface) / <alpha-value>)",
          surfaceLowest: "rgb(var(--brand-surface-lowest) / <alpha-value>)",
          surfaceLow: "rgb(var(--brand-surface-low) / <alpha-value>)",
          surfaceContainer: "rgb(var(--brand-surface-container) / <alpha-value>)",
          surfaceHigh: "rgb(var(--brand-surface-high) / <alpha-value>)",
          surfaceHighest: "rgb(var(--brand-surface-highest) / <alpha-value>)",
          outline: "rgb(var(--brand-outline) / <alpha-value>)",
          outlineVariant: "rgb(var(--brand-outline-variant) / <alpha-value>)",
          night: "rgb(var(--brand-night) / <alpha-value>)",
        },
      },
      fontFamily: {
        display: ["var(--font-playfair)", "Georgia", "serif"],
        body: ["var(--font-inter)", "system-ui", "sans-serif"],
        headline: ["var(--font-merriweather)", "Georgia", "serif"],
        broadsheet: ["var(--font-public-sans)", "system-ui", "sans-serif"],
      },
      maxWidth: {
        editorial: "1400px",
      },
      borderRadius: {
        card: "8px",
      },
      transitionTimingFunction: {
        premium: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
      keyframes: {
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        reveal: {
          "0%": { opacity: 0, transform: "translateY(14px)" },
          "100%": { opacity: 1, transform: "translateY(0)" },
        },
      },
      animation: {
        marquee: "marquee 28s linear infinite",
        reveal: "reveal 0.6s cubic-bezier(0.22, 1, 0.36, 1) both",
      },
    },
  },
  plugins: [],
};
