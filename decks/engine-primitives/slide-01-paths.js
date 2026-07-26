// Engine-primitives demo · PATH primitive.
// Coverage for the path/curve element type across both render paths (browser
// SVG + PPTX custGeom): cubic & quadratic Béziers, multi-segment polylines, a
// closed filled shape, arrowheads, and dashed/dotted strokes.
import { C } from "./palette";

// A row: left-hand label + a path drawn in the strip to its right.
// All path `points` are RELATIVE to each element's own x/y/w/h box (inches).
const LX = 0.5;   // label column x
const PX = 3.1;   // path strip x
const PW = 6.3;   // path strip width
const PH = 0.5;   // path strip height

const label = (y, t) => ({
  type: "text", x: LX, y: y + 0.14, w: 2.4, content: t,
  fontSize: 10, fontWeight: 700, color: C.ink, lineHeight: 1.1,
});

export default {
  id: "paths",
  title: "Path primitive",
  background: "FFFFFF",
  elements: [
    { type: "text", x: LX, y: 0.3, w: 9, content: "Path primitive",
      fontSize: 22, fontWeight: 800, color: C.ink, lineHeight: 1 },
    { type: "text", x: LX, y: 0.74, w: 9,
      content: "Bézier curves, polylines and arrowheads — one geometry, two render paths (SVG + PPTX custGeom)",
      fontSize: 10, color: C.muted, lineHeight: 1.2 },

    // 1 · cubic Bézier + end arrowhead
    label(1.25, "cubic Bézier\n+ arrowEnd"),
    { type: "path", x: PX, y: 1.25, w: PW, h: PH, stroke: C.teal, strokeW: 2.5, arrowEnd: "triangle",
      points: [
        { x: 0, y: PH },
        { x: PW, y: 0.05, curve: { type: "cubic", x1: PW * 0.35, y1: PH, x2: PW * 0.6, y2: 0.05 } },
      ] },

    // 2 · quadratic Bézier + end arrowhead
    label(2.0, "quadratic Bézier\n+ arrowEnd"),
    { type: "path", x: PX, y: 2.0, w: PW, h: PH, stroke: C.coral, strokeW: 2.5, arrowEnd: "triangle",
      points: [
        { x: 0, y: 0.1 },
        { x: PW, y: 0.1, curve: { type: "quadratic", x1: PW / 2, y1: PH + 0.35 } },
      ] },

    // 3 · multi-segment polyline (step connector) + end arrowhead
    label(2.75, "polyline\n(lineTo × n)"),
    { type: "path", x: PX, y: 2.75, w: PW, h: PH, stroke: C.ink, strokeW: 2, arrowEnd: "triangle",
      points: [
        { x: 0, y: 0.1 },
        { x: PW * 0.3, y: 0.1 },
        { x: PW * 0.3, y: PH - 0.05 },
        { x: PW, y: PH - 0.05 },
      ] },

    // 4 · closed filled shape (fill + stroke + close)
    label(3.5, "closed shape\n(fill + close)"),
    { type: "path", x: PX, y: 3.5, w: 1.1, h: PH, stroke: C.teal, strokeW: 1.5, fill: C.tealTint,
      points: [
        { x: 0, y: 0 },
        { x: 1.1, y: PH / 2 },
        { x: 0, y: PH },
        { close: true },
      ] },
    // a second closed shape (diamond), kept as a separate simple element
    { type: "path", x: PX + 1.6, y: 3.5, w: PH, h: PH, stroke: C.coral, strokeW: 1.5, fill: C.white,
      points: [
        { x: PH / 2, y: 0 },
        { x: PH, y: PH / 2 },
        { x: PH / 2, y: PH },
        { x: 0, y: PH / 2 },
        { close: true },
      ] },

    // 5 · dashed cubic
    label(4.25, "dashed stroke"),
    { type: "path", x: PX, y: 4.25, w: PW, h: PH, stroke: C.teal, strokeW: 2, dash: "dash", arrowEnd: "triangle",
      points: [
        { x: 0, y: 0.1 },
        { x: PW, y: PH - 0.05, curve: { type: "cubic", x1: PW * 0.4, y1: 0.1, x2: PW * 0.5, y2: PH - 0.05 } },
      ] },

    // 6 · dotted cubic
    label(4.95, "dotted stroke"),
    { type: "path", x: PX, y: 4.95, w: PW, h: PH, stroke: C.coral, strokeW: 2, dash: "dot", arrowEnd: "triangle",
      points: [
        { x: 0, y: PH - 0.05 },
        { x: PW, y: 0.1, curve: { type: "cubic", x1: PW * 0.4, y1: PH - 0.05, x2: PW * 0.5, y2: 0.1 } },
      ] },
  ],
};
