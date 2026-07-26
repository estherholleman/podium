// podium-pptx — public API surface.
//
// Deck files typically need only { theme, resolveSlide }:
//
//   import { theme, resolveSlide } from "podium-pptx";
//
// The React components are exported for advanced embedding (rendering slides
// inside your own app); the CLI (`podium-pptx dev` / `export`) covers the
// normal preview/export workflow without touching them.

export { theme } from "./theme.js";
export { layouts, resolveSlide } from "./layouts/index.js";
export { exportToPptx } from "./export/export-pptx.js";
export { default as SlideRenderer } from "./engine/SlideRenderer.jsx";
export { default as PresentationEngine } from "./engine/PresentationEngine.jsx";
