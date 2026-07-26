import { positionStyle, hex, ptToPx } from "./position";

export default function CalloutElement({ element: el, scale, theme }) {
  const fontSize = ptToPx(el.fontSize || theme?.defaults?.fontSize?.body || 14, scale);
  const borderWidth = (el.borderWidth || 3) * (scale.x / 96); // thin border
  const padding = `${0.12 * scale.y}px ${0.16 * scale.x}px`;

  return (
    <div
      style={{
        ...positionStyle(el, scale),
        borderLeft: `${Math.max(borderWidth, 3)}px solid ${hex(el.borderColor || theme?.colors?.secondary)}`,
        backgroundColor: hex(el.backgroundColor || theme?.colors?.lightGray || "F7F8FA"),
        borderRadius: `0 ${0.08 * scale.x}px ${0.08 * scale.x}px 0`,
        padding,
        boxSizing: "border-box",
      }}
    >
      <span
        style={{
          fontSize,
          fontWeight: el.fontWeight || 400,
          color: hex(el.color || theme?.colors?.warmGray),
          lineHeight: el.lineHeight || 1.5,
        }}
      >
        {el.content}
      </span>
    </div>
  );
}
