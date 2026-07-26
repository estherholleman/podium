// 05 · LAYOUT PRESETS — the `table` layout preset (exports as a REAL PPTX table).
export default {
  id: "layout-presets",
  title: "Layout presets",
  layout: "table",
  layoutProps: {
    title: "The seven layout presets",
    subtitle: "This table is built with the table preset and stays a real, editable table in the exported file.",
    compact: true,
    headers: ["Preset", "Best for", "Key props"],
    rows: [
      ["title", "Opening slide", "title, subtitle"],
      ["content", "Message + supporting body", "title, subtitle, bodyElements"],
      ["section", "Chapter dividers", "section, title, subtitle"],
      ["twoColumn", "Side-by-side content", "left, right, ratio"],
      ["table", "Data tables", "headers, rows, compact"],
      ["comparison", "Before/after, us/them", "leftLabel, rightLabel, rows, bridge"],
      ["cardGrid", "Feature/option overviews", "cards, columns"],
    ],
  },
};
