// 08 · PIPELINE DIAGRAM — hand-built from raw elements: bordered stacks for the
// steps, path elements with arrowheads as connectors. No layout preset.
import { theme } from "podium-pptx";

const t = theme.colors;

const BOX_W = 2.5;
const BOX_Y = 1.7;
const boxes = [
  { x: 0.6, icon: "AppWindow", title: "1 · Render", note: "React draws every slide in a hidden browser container" },
  { x: 3.75, icon: "Ruler", title: "2 · Measure", note: "Real geometry is read back; stacks flatten to absolute inches" },
  { x: 6.9, icon: "FileOutput", title: "3 · Generate", note: "pptxgenjs writes native text boxes, shapes and tables" },
];

const arrow = (x) => ({
  type: "path", x, y: BOX_Y + 0.55, w: 0.65, h: 0.3,
  stroke: t.accent, strokeW: 2.5, arrowEnd: "triangle",
  points: [
    { x: 0, y: 0.15 },
    { x: 0.65, y: 0.15, curve: { type: "quadratic", x1: 0.32, y1: 0 } },
  ],
});

export default {
  id: "pipeline",
  title: "Export pipeline",
  background: t.white,
  elements: [
    { type: "text", x: 0.75, y: 0.45, w: 8.5, content: "Measure, then generate",
      fontSize: 28, fontWeight: 700, color: t.primary, lineHeight: 1.2 },
    { type: "text", x: 0.75, y: 1.0, w: 8.5,
      content: "The browser is the layout engine. What you export is what you previewed — this diagram is stacks + paths, no preset.",
      fontSize: 12, color: t.warmGray, lineHeight: 1.4 },

    ...boxes.map((b) => ({
      type: "stack", x: b.x, y: BOX_Y, w: BOX_W,
      fill: t.lightGray, stroke: t.secondary, strokeW: 1.5, borderRadius: 0.1,
      padding: 0.18, gap: 0.08,
      children: [
        { type: "icon", name: b.icon, size: 0.3, color: t.accent, strokeWidth: 1.5 },
        { type: "text", content: b.title, fontSize: 13, fontWeight: 700, color: t.primary, lineHeight: 1.2 },
        { type: "text", content: b.note, fontSize: 10, color: t.warmGray, lineHeight: 1.35 },
      ],
    })),
    arrow(3.08),
    arrow(6.23),

    { type: "text", x: 0.75, y: 4.15, w: 8.5,
      content: "Because measurement happens on the real render, text never overflows its box in the export — what fits in the preview fits in PowerPoint.",
      fontSize: 11, color: t.muted, fontStyle: "italic", lineHeight: 1.45 },
  ],
};
