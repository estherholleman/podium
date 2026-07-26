import { positionStyle, hex } from "./position";

export default function ShapeElement({ element: el, scale }) {
  const style = {
    ...positionStyle(el, scale),
    backgroundColor: hex(el.fill),
    borderRadius: el.borderRadius != null ? el.borderRadius * scale.x : undefined,
    opacity: el.opacity != null ? el.opacity : 1,
    boxSizing: "border-box",
  };

  // Optional border on a rect (stroke = colour, strokeW = points, dash = dashed/dotted).
  // strokeW is interpreted in points so it stays consistent with the PPTX line width.
  if (el.stroke) {
    const wPx = (el.strokeW != null ? el.strokeW : 1) * (scale.x / 72);
    const dashStyle = el.dash === "dot" ? "dotted" : el.dash ? "dashed" : "solid";
    style.border = `${wPx}px ${dashStyle} ${hex(el.stroke)}`;
  }

  // Line shape: thin rectangle (optionally dashed via line.dash)
  if (el.shapeType === "line") {
    const lineColor = hex(el.line?.color || el.fill);
    const lineWidth = el.line?.width || 1;
    const lineStyle = el.line?.dash === "dot" ? "dotted" : el.line?.dash ? "dashed" : "solid";

    // Vertical line (w ≈ 0)
    if ((el.w || 0) < 0.01) {
      return (
        <div
          style={{
            ...positionStyle(el, scale),
            width: lineWidth,
            borderLeft: `${lineWidth}px ${lineStyle} ${lineColor}`,
          }}
        />
      );
    }

    // Horizontal line (h ≈ 0)
    return (
      <div
        style={{
          ...positionStyle(el, scale),
          height: lineWidth,
          ...(lineStyle === "solid"
            ? { backgroundColor: lineColor }
            : { borderTop: `${lineWidth}px ${lineStyle} ${lineColor}` }),
        }}
      />
    );
  }

  return <div style={style} />;
}
