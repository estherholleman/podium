// Headless render+export entry.
//
// This page is the automation core: it mounts NO interactive UI. It serves two
// jobs for the Node driver in src/node/core.mjs (or any other browser automation):
//
//   1. API host — window.__podiumHeadless:
//        .decks               deck metadata straight from the registry
//        .exportBase64(key)   full measure->pptxgenjs pipeline, base64 PPTX
//   2. Print view — ?deck=<key>&print=<N> renders slide N (1-based) chrome-free,
//      full-viewport, using the app's own PrintView component (single source of
//      truth with the interactive app, so screenshots can never drift from it).
//
// Without query params the page renders nothing: it is an API host, not a UI.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { PrintView } from "../App";
import { decks } from "virtual:podium-decks";
import { theme as defaultTheme } from "../theme";
import { exportToPptx } from "../export/export-pptx";

window.__podiumHeadless = {
  decks: Object.entries(decks).map(([key, deck]) => ({
    key,
    name: deck.name,
    description: deck.description,
    slides: deck.slides.length,
  })),
  exportBase64: async (key) => {
    const deck = decks[key];
    if (!deck) throw new Error(`Unknown deck "${key}"`);
    const theme = deck.theme || defaultTheme;
    return exportToPptx(deck.slides, { title: deck.name, theme, returnBase64: true });
  },
};

const params = new URLSearchParams(window.location.search);
const deckKey = params.get("deck");
const print = params.get("print");
const deck = deckKey ? decks[deckKey] : null;

if (deck && print) {
  createRoot(document.getElementById("root")).render(
    <StrictMode>
      <PrintView deck={deck} print={print} theme={deck.theme || defaultTheme} />
    </StrictMode>
  );
}
