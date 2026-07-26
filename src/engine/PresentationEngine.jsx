import { useState, useEffect, useCallback } from "react";
import SlideRenderer from "./SlideRenderer";
import { exportToPptx } from "../export/export-pptx";

export default function PresentationEngine({ slides, theme, title = "Presentation" }) {
  const [current, setCurrent] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [overview, setOverview] = useState(false);
  const [fadeKey, setFadeKey] = useState(0);

  const goTo = useCallback(
    (index) => {
      if (index >= 0 && index < slides.length) {
        setCurrent(index);
        setFadeKey((k) => k + 1);
        setOverview(false);
      }
    },
    [slides.length]
  );

  // Headless/scripted export hook: returns the deck as base64 (no download dialog).
  // Lets a CLI/agent grab the PPTX via `await window.__podiumExportBase64()`.
  useEffect(() => {
    window.__podiumExportBase64 = () => exportToPptx(slides, { title, theme, returnBase64: true });
    return () => { delete window.__podiumExportBase64; };
  }, [slides, title, theme]);

  useEffect(() => {
    const onKey = (e) => {
      if (overview) {
        if (e.key === "Escape") setOverview(false);
        return;
      }
      switch (e.key) {
        case "ArrowRight":
        case " ":
          e.preventDefault();
          goTo(current + 1);
          break;
        case "ArrowLeft":
          goTo(current - 1);
          break;
        case "Escape":
          setOverview(true);
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, overview, goTo]);

  if (overview) {
    return (
      <div
        style={{
          width: "100vw",
          height: "100vh",
          backgroundColor: "#1a1a2e",
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 16,
          padding: 32,
          boxSizing: "border-box",
          overflow: "auto",
          fontFamily: theme?.fonts?.heading || "system-ui",
        }}
      >
        {slides.map((slide, i) => (
          <button
            key={slide.id}
            onClick={() => goTo(i)}
            style={{
              background: i === current ? "#2d2d5e" : "#252545",
              border: i === current ? "2px solid #6366f1" : "2px solid transparent",
              borderRadius: 8,
              padding: "16px 12px",
              cursor: "pointer",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 8,
              color: "#fff",
            }}
          >
            <span style={{ fontSize: 20, fontWeight: 700, opacity: 0.5 }}>
              {i + 1}
            </span>
            <span style={{ fontSize: 13, opacity: 0.8 }}>
              {slide.title}
            </span>
          </button>
        ))}
      </div>
    );
  }

  const slide = slides[current];
  if (!slide) return null;

  return (
    <div
      style={{
        width: "100vw",
        height: "100vh",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Slide content */}
      <div
        key={fadeKey}
        style={{
          width: "100%",
          height: "100%",
          animation: "fadeIn 0.25s ease-in",
        }}
      >
        {slide.component ? (
          <slide.component />
        ) : (
          <SlideRenderer slide={slide} theme={theme} />
        )}
      </div>

      {/* Navigation arrows */}
      {current > 0 && (
        <button
          onClick={() => goTo(current - 1)}
          style={{
            position: "absolute",
            left: 16,
            top: "50%",
            transform: "translateY(-50%)",
            background: "rgba(0,0,0,0.2)",
            border: "none",
            color: "#fff",
            fontSize: 24,
            borderRadius: "50%",
            width: 40,
            height: 40,
            cursor: "pointer",
            opacity: 0.5,
          }}
        >
          &larr;
        </button>
      )}
      {current < slides.length - 1 && (
        <button
          onClick={() => goTo(current + 1)}
          style={{
            position: "absolute",
            right: 16,
            top: "50%",
            transform: "translateY(-50%)",
            background: "rgba(0,0,0,0.2)",
            border: "none",
            color: "#fff",
            fontSize: 24,
            borderRadius: "50%",
            width: 40,
            height: 40,
            cursor: "pointer",
            opacity: 0.5,
          }}
        >
          &rarr;
        </button>
      )}

      {/* Slide counter */}
      <div
        style={{
          position: "absolute",
          bottom: 16,
          right: 24,
          color: "rgba(128,128,128,0.6)",
          fontSize: 13,
          fontFamily: "system-ui",
        }}
      >
        {current + 1} / {slides.length}
      </div>

      {/* Keyboard hint + export button */}
      <div
        style={{
          position: "absolute",
          bottom: 16,
          left: 24,
          color: "rgba(128,128,128,0.4)",
          fontSize: 11,
          fontFamily: "system-ui",
          display: "flex",
          gap: 16,
          alignItems: "center",
        }}
      >
        <span>&larr; &rarr; navigate &middot; ESC overview</span>
        <button
          onClick={async () => {
            setExporting(true);
            try {
              await exportToPptx(slides, { title, theme });
            } catch (err) {
              console.error("Export failed:", err);
            }
            setExporting(false);
          }}
          style={{
            background: "rgba(128,128,128,0.15)",
            border: "1px solid rgba(128,128,128,0.3)",
            borderRadius: 4,
            color: "rgba(128,128,128,0.6)",
            fontSize: 11,
            padding: "3px 8px",
            cursor: exporting ? "wait" : "pointer",
            fontFamily: "system-ui",
          }}
        >
          {exporting ? "Exporting..." : "Export PPTX"}
        </button>
      </div>

      {/* Fade animation */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
      `}</style>
    </div>
  );
}
