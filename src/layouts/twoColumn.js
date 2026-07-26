// Two-column layout: content area split into left and right columns
// Usage: twoColumnSlide({ title, subtitle, left, right, ratio, theme })
// left/right are arrays of elements with positions relative to their column
export function twoColumnSlide({ title, subtitle, left = [], right = [], ratio = "1:1", gap = 0.4, theme }) {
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
      fontSize: 11,
      color: t.warmGray,
      lineHeight: 1.3,
    });
    bodyY += 0.4;
  }

  // Calculate column widths from ratio
  const [lRatio, rRatio] = ratio.split(":").map(Number);
  const totalW = 8.5;
  const leftW = (totalW - gap) * (lRatio / (lRatio + rRatio));
  const rightW = (totalW - gap) * (rRatio / (lRatio + rRatio));
  const leftX = 0.75;
  const rightX = leftX + leftW + gap;

  // Place left column elements
  for (const el of left) {
    elements.push({
      ...el,
      x: (el.x || 0) + leftX,
      y: (el.y || 0) + bodyY,
      w: el.w || leftW,
    });
  }

  // Place right column elements
  for (const el of right) {
    elements.push({
      ...el,
      x: (el.x || 0) + rightX,
      y: (el.y || 0) + bodyY,
      w: el.w || rightW,
    });
  }

  return {
    background: t.white,
    elements,
  };
}
