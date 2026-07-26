// Table layout: content slide with a positioned table element
// Usage: tableSlide({ title, subtitle, headers, rows, compact, theme })
export function tableSlide({ title, subtitle, headers, rows, compact = false, theme }) {
  const t = theme.colors;
  const { elements, bodyY } = contentHeader({ title, subtitle, theme });

  // Estimate table height from row count
  const rowH = compact ? 0.3 : 0.4;
  const tableH = (rows.length + 1) * rowH + 0.2;

  elements.push({
    type: "table",
    x: 0.75, y: bodyY, w: 8.5, h: Math.min(tableH, 4.0),
    headers,
    rows,
    fontSize: compact ? 10 : 12,
    headerFontSize: compact ? 10 : 12,
    headerColor: t.primary,
    headerBorderColor: t.primary,
    color: t.warmGray,
    firstColColor: t.primary,
  });

  return {
    background: t.white,
    elements,
  };
}

// Shared helper for content header
function contentHeader({ title, subtitle, theme }) {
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

  return { elements, bodyY };
}
