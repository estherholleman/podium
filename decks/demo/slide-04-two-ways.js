// 04 · TWO WAYS TO BUILD — the `twoColumn` layout preset.
export default {
  id: "two-ways",
  title: "Two ways to build",
  layout: "twoColumn",
  layoutProps: {
    title: "Two ways to build a slide",
    subtitle: "Start with a preset; drop to raw elements when the slide is truly custom.",
    ratio: "1:1",
    left: [
      { type: "text", y: 0.1, content: "Layout presets", fontSize: 15, fontWeight: 700, color: "1A1A2E" },
      {
        type: "list",
        y: 0.5,
        items: [
          "title, content, section, twoColumn, table, comparison, cardGrid",
          "One object of props in — a finished slide out",
          "Consistent margins and typography for free",
        ],
        fontSize: 11.5, color: "6B6B6B", lineHeight: 1.45,
      },
    ],
    right: [
      { type: "text", y: 0.1, content: "Raw elements", fontSize: 15, fontWeight: 700, color: "1A1A2E" },
      {
        type: "list",
        y: 0.5,
        items: [
          "Position anything with x / y / w / h in inches",
          "Or let stacks auto-layout children like flexbox",
          "Mix freely: a preset slide plus extraElements on top",
        ],
        fontSize: 11.5, color: "6B6B6B", lineHeight: 1.45,
      },
    ],
  },
};
