// Card grid layout: rows of icon+title+description cards using stacks
// Usage: cardGridSlide({ title, subtitle, cards, columns, footer, theme })
// columns: array defining cards per row, e.g. [3, 2] = 3 on top, 2 on bottom
export function cardGridSlide({ title, subtitle, cards = [], columns = [3], footer, cardAlign = "left", theme }) {
  const t = theme.colors;
  const elements = [];
  let y = 0.45;

  // Header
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
    y += 0.55;
  }

  if (subtitle) {
    elements.push({
      type: "text",
      x: 0.75, y, w: 8.5,
      content: subtitle,
      fontSize: 11,
      color: t.warmGray,
      lineHeight: 1.3,
    });
    y += 0.45;
  }

  // Compute card layout
  const LEFT = 0.75;
  const CONTENT_W = 8.5;
  const GAP = 0.2;
  const CARD_H_ESTIMATE = 1.4; // for row spacing; stack auto-sizes actual height
  const isCentered = cardAlign === "center";

  let cardIdx = 0;
  for (const colCount of columns) {
    const cardW = (CONTENT_W - (colCount - 1) * GAP) / colCount;

    for (let col = 0; col < colCount && cardIdx < cards.length; col++) {
      const card = cards[cardIdx++];
      const x = LEFT + col * (cardW + GAP);
      const pad = 0.15;

      const children = [];

      if (card.icon) {
        children.push({
          type: "icon",
          name: card.icon,
          size: 0.28,
          color: card.iconColor || t.secondary,
          strokeWidth: 1.5,
        });
      }

      if (card.title) {
        children.push({
          type: "text",
          content: card.title,
          fontSize: 11,
          fontWeight: 700,
          color: card.titleColor || t.primary,
          lineHeight: 1.3,
          align: isCentered ? "center" : "left",
        });
      }

      if (card.description) {
        children.push({
          type: "text",
          content: card.description,
          fontSize: 10,
          color: card.descColor || t.warmGray,
          lineHeight: 1.4,
          align: isCentered ? "center" : "left",
        });
      }

      elements.push({
        type: "stack",
        x,
        y,
        w: cardW,
        fill: card.fill || undefined,
        borderRadius: 0.1,
        padding: pad,
        gap: 0.08,
        align: isCentered ? "center" : undefined,
        children,
      });
    }

    y += CARD_H_ESTIMATE + GAP;
  }

  // Footer
  if (footer) {
    elements.push({
      type: "text",
      x: 0.75, y, w: 8.5,
      content: footer,
      fontSize: 11,
      color: t.warmGray,
      fontStyle: "italic",
      lineHeight: 1.5,
    });
  }

  return {
    background: t.white,
    elements,
  };
}
