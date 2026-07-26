// Stack element — renders children in a CSS flex column with automatic
// spacing, optional background, and optional accent border.
// Receives a `renderElement` function from the parent (SlideRenderer /
// MeasurementRenderer) to avoid circular ELEMENT_MAP imports.
import { positionStyle, hex } from "./position";

export default function StackElement({ element: el, scale, theme, renderElement }) {
  const gap = (el.gap || 0) * scale.y;
  const padding = parsePadding(el.padding, scale);
  const borderRadius = el.borderRadius != null ? el.borderRadius * scale.x : undefined;

  // The stack container itself is positioned (absolute when x/y present,
  // relative when participating in a flow slide).
  const isRow = el.direction === "row";
  const containerStyle = {
    ...positionStyle(el, scale),
    display: "flex",
    flexDirection: isRow ? "row" : "column",
    gap,
    padding,
    boxSizing: "border-box",
    backgroundColor: hex(el.fill),
    borderRadius,
    overflow: "hidden",
    // A row stack (e.g. a hanging-indent bullet: arrow cell + text cell) keeps its
    // cells top-aligned so the marker lines up with the first line of the text.
    alignItems: isRow
      ? "flex-start"
      : el.align === "center" ? "center" : el.align === "right" ? "flex-end" : undefined,
  };

  // Optional full 4-sided border — same contract as rects (ShapeElement):
  // stroke (colour), strokeW (points), dash ("dash"|"dot"). Lets a stack carry a
  // real outline instead of the panel-fill + coloured-left-accent workaround.
  // strokeW is in points so it stays consistent with the PPTX line width.
  if (el.stroke) {
    const wPx = (el.strokeW != null ? el.strokeW : 1) * (scale.x / 72);
    const dashStyle = el.dash === "dot" ? "dotted" : el.dash ? "dashed" : "solid";
    containerStyle.border = `${wPx}px ${dashStyle} ${hex(el.stroke)}`;
  }

  // Optional accent border (left, right, top, or bottom)
  if (el.borderLeft) {
    containerStyle.borderLeft = `${(el.borderLeft.w || 0.02) * scale.x}px solid ${hex(el.borderLeft.color)}`;
  }
  if (el.borderTop) {
    containerStyle.borderTop = `${(el.borderTop.w || 0.02) * scale.y}px solid ${hex(el.borderTop.color)}`;
  }
  if (el.borderRight) {
    containerStyle.borderRight = `${(el.borderRight.w || 0.02) * scale.x}px solid ${hex(el.borderRight.color)}`;
  }
  if (el.borderBottom) {
    containerStyle.borderBottom = `${(el.borderBottom.w || 0.02) * scale.y}px solid ${hex(el.borderBottom.color)}`;
  }

  return (
    <div style={containerStyle}>
      {(el.children || []).map((child, i) => {
        // Children inherit the stack's width (minus padding) and flow
        // vertically. They can specify `w` to override width.
        const childStyle = {};
        if (child.w != null) {
          childStyle.width = child.w * scale.x;
          if (child.align === "center") childStyle.alignSelf = "center";
          else if (child.align === "right") childStyle.alignSelf = "flex-end";
        }

        return (
          <div key={i} data-stack-child={i} style={childStyle}>
            {renderElement(child, i)}
          </div>
        );
      })}
    </div>
  );
}

function parsePadding(padding, scale) {
  if (padding == null) return undefined;
  if (typeof padding === "number") return padding * scale.y;
  // { top, right, bottom, left } — all in inches
  const t = (padding.top || 0) * scale.y;
  const r = (padding.right || 0) * scale.x;
  const b = (padding.bottom || 0) * scale.y;
  const l = (padding.left || 0) * scale.x;
  return `${t}px ${r}px ${b}px ${l}px`;
}
