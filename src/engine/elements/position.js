// Convert inches to positioned CSS style.
// When x and y are both undefined the element participates in normal flow
// (position: relative) instead of being absolutely placed.
export function positionStyle(el, scale) {
  const hasPosition = el.x != null && el.y != null;

  return {
    position: hasPosition ? "absolute" : "relative",
    left: hasPosition ? el.x * scale.x : undefined,
    top: hasPosition ? el.y * scale.y : undefined,
    width: el.w != null ? el.w * scale.x : undefined,
    height: el.h != null ? el.h * scale.y : undefined,
    transform: el.rotate ? `rotate(${el.rotate}deg)` : undefined,
  };
}

// Convert 6-char hex to CSS color.
// Defensive: some decks pass object-form colour values (e.g. a border expressed
// as `stroke: { color, w }`) where a colour string is expected. Unwrap the
// `.color` field rather than crashing on `color.startsWith`. Anything that is
// still not a non-empty string after unwrapping yields undefined.
export function hex(color) {
  if (color && typeof color === "object") color = color.color;
  if (typeof color !== "string" || !color) return undefined;
  return color.startsWith("#") ? color : `#${color}`;
}

// Convert points to scaled pixels
export function ptToPx(pt, scale) {
  // 1pt = 1/72 inch. Scale by the vertical scale factor.
  return (pt / 72) * scale.y;
}
