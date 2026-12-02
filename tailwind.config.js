/** Tailwind scans these files and keeps only the classes it finds. */
module.exports = {
  darkMode: "class",
  content: ["./static/**/*.{html,js}"],
  theme: {
    extend: {
      fontFamily: {
        display: [
          "Manrope",
          "Plus Jakarta Sans",
          "Geist",
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "sans-serif",
        ],
        sans: [
          "Inter",
          "DM Sans",
          "Geist",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
        mono: [
          "JetBrains Mono",
          "Geist Mono",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Consolas",
          "monospace",
        ],
      },
      boxShadow: {
        xs: "0 1px 2px 0 rgba(15, 23, 42, 0.04)",
        card: "0 1px 2px 0 rgba(15, 23, 42, 0.04), 0 4px 12px -2px rgba(15, 23, 42, 0.04)",
        elevated: "0 2px 6px -1px rgba(15, 23, 42, 0.05), 0 12px 28px -6px rgba(15, 23, 42, 0.08)",
        hero: "0 1px 2px 0 rgba(15, 23, 42, 0.05), 0 10px 30px -8px rgba(15, 23, 42, 0.07)",
      },
    },
  },
  plugins: [],
};
