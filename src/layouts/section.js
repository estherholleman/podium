// Section divider layout: dark background, left-aligned section label + title
// Usage: sectionSlide({ section, title, subtitle, theme })
export function sectionSlide({ section, title, subtitle, theme }) {
  const t = theme.colors;
  const elements = [];

  if (section) {
    elements.push({
      type: "text",
      x: 0.8, y: 2.0, w: 8.0,
      content: section,
      fontSize: 12,
      fontWeight: 600,
      color: t.secondary,
      letterSpacing: 2,
      textTransform: "uppercase",
      opacity: 0.8,
      lineHeight: 1.2,
    });
  }

  if (title) {
    elements.push({
      type: "text",
      x: 0.8, y: 2.4, w: 8.0,
      content: title,
      fontSize: 34,
      fontWeight: 700,
      color: t.white,
      lineHeight: 1.2,
    });
  }

  if (subtitle) {
    elements.push({
      type: "text",
      x: 0.8, y: 3.3, w: 8.0,
      content: subtitle,
      fontSize: 16,
      color: t.white,
      opacity: 0.7,
      lineHeight: 1.5,
    });
  }

  return {
    background: t.primary,
    textColor: t.white,
    elements,
  };
}
