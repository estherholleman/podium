// 02 · HOW IT WORKS — the `content` layout preset + a real PPTX list element.
export default {
  id: "how-it-works",
  title: "How it works",
  layout: "content",
  layoutProps: {
    title: "How it works",
    subtitle: "A deck is a folder; a slide is a JavaScript object.",
    bodyElements: [
      {
        type: "text",
        x: 0.75, y: 0.25, w: 8.5,
        content:
          "Every slide is plain data: an element tree of text, shapes, tables, icons and stacks. " +
          "The browser renders it for preview with hot reload; the exporter measures that exact render " +
          "and rebuilds it as native PowerPoint objects.",
        fontSize: 13, color: "6B6B6B", lineHeight: 1.5,
      },
      {
        type: "list",
        x: 0.75, y: 1.35, w: 8.5,
        items: [
          "Create decks/my-deck/index.js exporting an array of slide objects",
          "podium-pptx dev — preview in the browser, edits hot-reload",
          "podium-pptx export --deck my-deck --pptx out.pptx — a real .pptx, every text box editable",
          "Slides are data, not drawings — which is why an AI agent can write them for you",
        ],
        fontSize: 12.5, color: "6B6B6B", lineHeight: 1.5,
      },
    ],
  },
};
