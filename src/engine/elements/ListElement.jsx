import { positionStyle, hex, ptToPx } from "./position";

export default function ListElement({ element: el, scale, theme }) {
  const fontSize = ptToPx(el.fontSize || theme?.defaults?.fontSize?.body || 14, scale);
  const gap = (el.gap || 0.1) * scale.y;
  const iconSize = ptToPx(el.iconSize || 14, scale);

  return (
    <div
      style={{
        ...positionStyle(el, scale),
        display: "flex",
        flexDirection: "column",
        gap,
      }}
    >
      {(el.items || []).map((item, i) => (
        <div
          key={i}
          style={{
            display: "flex",
            gap: 0.1 * scale.x,
            alignItems: "flex-start",
          }}
        >
          {el.bullet !== false && (
            <span
              style={{
                fontSize,
                color: hex(el.bulletColor || el.color),
                flexShrink: 0,
                marginTop: fontSize * 0.1,
              }}
            >
              {el.bullet === "number" ? `${i + 1}.` : "\u2022"}
            </span>
          )}
          <span
            style={{
              fontSize,
              fontWeight: el.fontWeight || 400,
              color: hex(el.color) || "#000000",
              lineHeight: el.lineHeight || 1.5,
            }}
          >
            {item}
          </span>
        </div>
      ))}
    </div>
  );
}
