import { useState, useEffect } from "react";
import PresentationEngine from "./engine/PresentationEngine";
import SlideRenderer from "./engine/SlideRenderer";
import { decks } from "virtual:podium-decks";
import { theme as defaultTheme } from "./theme";

// Chrome-free print view. `?deck=X&print=N` renders slide N (1-based) filling the viewport
// with no navigation chrome — clean per-slide screenshots and PDF pages. `print=all` stacks
// every slide top-to-bottom with page breaks (for a whole-deck PDF).
// Named export: the headless entry (src/headless/main.jsx) renders this exact component,
// so headless screenshots and app print screenshots can never drift apart.
export function PrintView({ deck, print, theme }) {
  const pageStyle = { width: "100vw", height: "100vh", position: "relative", background: "#fff" };
  if (print === "all") {
    return (
      <div style={{ background: "#fff" }}>
        {deck.slides.map((slide, i) => (
          <div key={slide.id} style={{ ...pageStyle, breakAfter: "page", pageBreakAfter: "always" }}>
            <SlideRenderer slide={slide} theme={theme} />
          </div>
        ))}
      </div>
    );
  }
  const idx = Math.max(0, Math.min(deck.slides.length - 1, parseInt(print, 10) - 1 || 0));
  const slide = deck.slides[idx];
  return (
    <div style={pageStyle}>
      <SlideRenderer slide={slide} theme={theme} />
    </div>
  );
}

function DeckPicker() {
  return (
    <div
      style={{
        width: "100vw",
        height: "100vh",
        backgroundColor: "#0a0a1a",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 32,
        fontFamily: defaultTheme.fonts.heading,
      }}
    >
      <h1 style={{ color: "#fff", fontSize: 28, fontWeight: 700, margin: 0 }}>
        Podium
      </h1>
      <div style={{ display: "flex", gap: 20, flexWrap: "wrap", justifyContent: "center" }}>
        {Object.entries(decks).map(([key, deck]) => (
          <a
            key={key}
            href={`?deck=${key}`}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 8,
              padding: "28px 32px",
              backgroundColor: "#1a1a2e",
              borderRadius: 12,
              border: "1px solid #2a2a4e",
              color: "#fff",
              textDecoration: "none",
              minWidth: 240,
              transition: "border-color 0.15s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.borderColor = "#6366f1")}
            onMouseLeave={(e) => (e.currentTarget.style.borderColor = "#2a2a4e")}
          >
            <span style={{ fontSize: 18, fontWeight: 600 }}>{deck.name}</span>
            <span style={{ fontSize: 13, color: "#888", lineHeight: 1.4 }}>
              {deck.description}
            </span>
            <span style={{ fontSize: 12, color: "#555", marginTop: 4 }}>
              {deck.slides.length} slides
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const [deckKey, setDeckKey] = useState(null);
  const [print, setPrint] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setDeckKey(params.get("deck"));
    setPrint(params.get("print"));
  }, []);

  if (!deckKey || !decks[deckKey]) {
    return <DeckPicker />;
  }

  const deck = decks[deckKey];
  const theme = deck.theme || defaultTheme;

  if (print) {
    return <PrintView deck={deck} print={print} theme={theme} />;
  }

  return (
    <PresentationEngine
      slides={deck.slides}
      theme={theme}
      title={deck.name}
    />
  );
}
