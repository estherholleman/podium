// Content slide layout: white background, title + subtitle header, body area below
// Usage: contentSlide({ title, subtitle, bodyElements, theme })
// bodyElements are placed relative to the content area (y offset added automatically)
export function contentSlide({ title, subtitle, bodyElements = [], theme }) {
  const t = theme.colors;
  const elements = [];
  let bodyY = 0.45;

  if (title) {
    elements.push({
      type: "text",
      x: 0.75, y: bodyY, w: 8.5,
      content: title,
      fontSize: 28,
      fontWeight: 700,
      color: t.primary,
      lineHeight: 1.2,
    });
    bodyY += 0.55;
  }

  if (subtitle) {
    elements.push({
      type: "text",
      x: 0.75, y: bodyY, w: 8.5,
      content: subtitle,
      fontSize: 14,
      color: t.warmGray,
      lineHeight: 1.5,
    });
    bodyY += 0.4;
  }

  // Add body elements with y offset
  for (const el of bodyElements) {
    elements.push({
      ...el,
      y: (el.y || 0) + bodyY,
    });
  }

  return {
    background: t.white,
    elements,
  };
}
