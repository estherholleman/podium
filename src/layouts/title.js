// Title slide layout: dark background, centered content
// Usage: titleSlide({ title, subtitle, accentBars, theme })
export function titleSlide({ title, subtitle, accentBars = true, theme }) {
  const t = theme.colors;
  const elements = [];

  if (accentBars) {
    elements.push(
      { type: "shape", shapeType: "rect", x: 4.38, y: 2.0, w: 0.5, h: 0.04, fill: t.secondary, borderRadius: 0.02 },
      { type: "shape", shapeType: "rect", x: 5.0, y: 2.0, w: 0.5, h: 0.04, fill: t.accent, borderRadius: 0.02 },
    );
  }

  if (title) {
    elements.push({
      type: "text",
      x: 1.0, y: 2.2, w: 8.0,
      content: title,
      fontSize: 36,
      fontWeight: 700,
      color: t.white,
      align: "center",
      lineHeight: 1.15,
    });
  }

  if (subtitle) {
    elements.push({
      type: "text",
      x: 2.0, y: 3.5, w: 6.0,
      content: subtitle,
      fontSize: 16,
      color: t.white,
      opacity: 0.7,
      align: "center",
      lineHeight: 1.5,
    });
  }

  return {
    background: t.primary,
    textColor: t.white,
    elements,
  };
}
