// Comparison layout: two columns with center divider, headers, and row pairs
// Usage: comparisonSlide({ title, leftLabel, rightLabel, leftSub, rightSub, rows, bridge, theme })
export function comparisonSlide({ title, leftLabel, rightLabel, leftSub, rightSub, rows = [], bridge, footer, theme }) {
  const t = theme.colors;
  const elements = [];
  let y = 0.45;

  // Title
  if (title) {
    elements.push({
      type: "text",
      x: 0.75, y, w: 8.5,
      content: title,
      fontSize: 28,
      fontWeight: 700,
      color: t.primary,
      lineHeight: 1.2,
    });
    y += 0.7;
  }

  const colW = 3.9;
  const leftX = 0.75;
  const rightX = 5.35;
  const dividerX = 4.95;

  // Column headers
  elements.push(
    { type: "text", x: leftX, y, w: colW, content: leftLabel, fontSize: 10, fontWeight: 600, color: t.secondary, textTransform: "uppercase", letterSpacing: 1.5, align: "right" },
    { type: "text", x: rightX, y, w: colW, content: rightLabel, fontSize: 10, fontWeight: 600, color: t.secondary, textTransform: "uppercase", letterSpacing: 1.5 },
  );
  y += 0.25;

  // Sub-labels
  if (leftSub || rightSub) {
    if (leftSub) elements.push({ type: "text", x: leftX, y, w: colW, content: leftSub, fontSize: 10, color: t.muted, align: "right" });
    if (rightSub) elements.push({ type: "text", x: rightX, y, w: colW, content: rightSub, fontSize: 10, color: t.muted });
    y += 0.35;
  }

  // Row pairs with center divider
  const rowStartY = y;
  for (const row of rows) {
    elements.push(
      { type: "text", x: leftX, y, w: colW, content: row.left, fontSize: 11, color: t.warmGray, lineHeight: 1.4, align: "right" },
      { type: "text", x: rightX, y, w: colW, content: row.right, fontSize: 11, color: t.warmGray, lineHeight: 1.4 },
    );
    y += 0.35;
  }

  // Center divider line
  elements.push({
    type: "shape",
    shapeType: "line",
    x: dividerX, y: rowStartY - 0.35, w: 0, h: y - rowStartY + 0.2,
    line: { color: t.midGray, width: 1 },
  });

  // Bridge statement
  if (bridge) {
    y += 0.15;
    elements.push(
      { type: "shape", shapeType: "line", x: 2.5, y, w: 5.0, h: 0, line: { color: t.midGray, width: 1 } },
      { type: "text", x: 1.5, y: y + 0.1, w: 7.0, content: bridge, fontSize: 11, color: t.warmGray, fontStyle: "italic", align: "center", lineHeight: 1.6 },
      { type: "shape", shapeType: "line", x: 2.5, y: y + 0.7, w: 5.0, h: 0, line: { color: t.midGray, width: 1 } },
    );
    y += 0.85;
  }

  // Footer section (e.g., checklist heading + items)
  if (footer) {
    for (const el of footer) {
      elements.push({ ...el, y: (el.y || 0) + y });
    }
  }

  return {
    background: t.white,
    elements,
  };
}
