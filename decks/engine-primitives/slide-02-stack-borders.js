// Engine-primitives demo · FULL 4-SIDED STACK BORDERS.
// Coverage for the stack border contract (stroke/strokeW/dash — the same one
// rects carry). A stack can draw a real outline instead of the old workaround
// (panel-fill + a coloured left-accent), in both render paths.
import { C } from "./palette";

const SY = 1.5;   // row of stacks
const SW = 2.1;   // stack width
const pad = { top: 0.16, right: 0.16, bottom: 0.16, left: 0.16 };

const stackChildren = (heading, note) => [
  { type: "text", content: heading, fontSize: 11, fontWeight: 800, color: C.ink, lineHeight: 1.1 },
  { type: "text", content: note, fontSize: 8.5, color: C.muted, lineHeight: 1.2 },
];

export default {
  id: "stack-borders",
  title: "Stack borders",
  background: "FFFFFF",
  elements: [
    { type: "text", x: 0.5, y: 0.3, w: 9, content: "Full borders on stacks",
      fontSize: 22, fontWeight: 800, color: C.ink, lineHeight: 1 },
    { type: "text", x: 0.5, y: 0.74, w: 9,
      content: "stroke / strokeW / dash, the same border contract as rects, in both render paths",
      fontSize: 10, color: C.muted, lineHeight: 1.2 },

    // A · full solid border, no fill
    { type: "stack", x: 0.5, y: SY, w: SW, stroke: C.teal, strokeW: 1.5, borderRadius: 0.08,
      padding: pad, gap: 0.06,
      children: stackChildren("Full border", "stroke + strokeW, no fill") },

    // B · full dashed border + panel fill
    { type: "stack", x: 2.9, y: SY, w: SW, fill: C.panel, stroke: C.coral, strokeW: 1.5, dash: "dash",
      borderRadius: 0.08, padding: pad, gap: 0.06,
      children: stackChildren("Dashed + fill", "dash + fill combined") },

    // C · full dotted border
    { type: "stack", x: 5.3, y: SY, w: SW, fill: C.white, stroke: C.muted, strokeW: 1.5, dash: "dot",
      borderRadius: 0.08, padding: pad, gap: 0.06,
      children: stackChildren("Dotted border", "dash: \"dot\"") },

    // D · the OLD workaround, for contrast (panel-fill + left-accent only)
    { type: "stack", x: 7.7, y: SY, w: SW, fill: C.panel, borderRadius: 0.08,
      borderLeft: { w: 0.05, color: C.teal }, padding: pad, gap: 0.06,
      children: stackChildren("Old workaround", "fill + left-accent") },

    // caption row
    { type: "text", x: 0.5, y: 3.1, w: 9,
      content: "A/B/C use the full border; D is the old fill + left-accent workaround it replaces.",
      fontSize: 9, color: C.muted, lineHeight: 1.3 },

    // A nested stack with a full border wrapping an inner bordered stack — exercises
    // the recursive flatten path (border shape emitted per nesting level).
    { type: "stack", x: 0.5, y: 3.6, w: 4.5, fill: C.white, stroke: C.ink, strokeW: 1.5, borderRadius: 0.1,
      padding: { top: 0.18, right: 0.18, bottom: 0.18, left: 0.18 }, gap: 0.12,
      children: [
        { type: "text", content: "Nested stacks with borders", fontSize: 11, fontWeight: 800, color: C.ink, lineHeight: 1.1 },
        { type: "stack", w: 4.14, fill: C.tealTint, stroke: C.teal, strokeW: 1, dash: "dash",
          borderRadius: 0.06, padding: 0.12, gap: 0.04,
          children: [
            { type: "text", content: "Inner stack with its own dashed border", fontSize: 9, fontWeight: 700, color: C.teal, lineHeight: 1.1 },
            { type: "text", content: "each nesting level gets its own border shape in the PPTX flatten", fontSize: 8, color: C.muted, lineHeight: 1.2 },
          ] },
      ] },
  ],
};
