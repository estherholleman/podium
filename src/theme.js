// Default theme for presentations
// Colors use 6-char hex WITHOUT # prefix (matches pptxgenjs format)
// React renderer prepends # at render time
// Font sizes in points (matches PowerPoint convention)
//
// A deck can override this wholesale by exporting its own `theme` object from
// its index.js (same shape). Layout presets only rely on the semantic keys
// below (primary/secondary/accent/neutrals), so a re-themed deck stays valid.

export const theme = {
  // --- Colors (6-char hex, no #) ---
  colors: {
    primary: "1A1A2E",       // deep ink — title/section backgrounds
    secondary: "16607A",     // teal — secondary accent, highlights
    accent: "E4572E",        // warm orange — the "look here" color
    // Neutrals
    white: "FFFFFF",
    lightGray: "F7F8FA",
    midGray: "E2E5EA",
    warmGray: "6B6B6B",
    muted: "8896A8",
  },

  // --- Fonts ---
  fonts: {
    heading: "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
    body: "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
  },

  // --- Default sizes (in points) ---
  defaults: {
    fontSize: {
      h1: 36,
      h2: 22,
      body: 14,
      small: 12,
      caption: 11,
    },
    lineHeight: 1.4,
  },

  // --- Slide canvas ---
  slide: {
    width: 10,       // inches
    height: 5.625,   // inches (16:9)
  },
};
