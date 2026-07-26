// 03 · ELEMENT TYPES — the `cardGrid` layout preset with lucide icons.
// Icon names are lucide-react component names (PascalCase): https://lucide.dev
export default {
  id: "elements",
  title: "Element types",
  layout: "cardGrid",
  layoutProps: {
    title: "Nine element types",
    subtitle: "Everything on a slide is one of these — each renders in the browser AND as a native PPTX object.",
    columns: [5, 4],
    cards: [
      { icon: "Type", title: "text", description: "Rich text: size, weight, color, alignment, line height" },
      { icon: "Square", title: "shape", description: "Rects, lines, ellipses — fills, borders, dashes" },
      { icon: "List", title: "list", description: "Bulleted lists that stay real lists in PowerPoint" },
      { icon: "Table", title: "table", description: "Real PPTX tables with per-cell styling" },
      { icon: "Sparkles", title: "icon", description: "Any lucide icon, exported as vector SVG" },
      { icon: "Image", title: "image", description: "PNG/JPG/SVG, positioned and sized in inches" },
      { icon: "Layers", title: "stack", description: "Flexbox for slides: auto-layout children, borders, fills" },
      { icon: "Spline", title: "path", description: "Bézier curves, polylines, arrowheads" },
      { icon: "MessageSquare", title: "callout", description: "Emphasis boxes for quotes and key messages" },
    ],
  },
};
