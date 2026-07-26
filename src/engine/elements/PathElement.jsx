import { positionStyle, hex } from "./position";

// Path / curve primitive — draws arbitrary line and Bézier geometry.
//
// Renders in BOTH paths: the browser (this SVG component) and PPTX export
// (pptx-renderer `renderPath`, via pptxgenjs custom geometry). This replaces the
// old workaround of faking curved arrows with lucide icons.
//
// The element carries a bounding box (x, y, w, h in inches, absolute on the
// slide). Its `points` are expressed RELATIVE to that box (0..w, 0..h in inches).
// The `points` vocabulary is intentionally identical to pptxgenjs custGeom so the
// two render paths stay faithful with no lossy conversion — the deck author writes
// geometry once, both renderers read the same array:
//
//   { x, y }                                          first entry => moveTo, later => lineTo
//   { x, y, moveTo: true }                            start a new sub-path
//   { x, y, curve: { type: "cubic", x1, y1, x2, y2 } } cubic Bézier to (x,y)
//   { x, y, curve: { type: "quadratic", x1, y1 } }     quadratic Bézier to (x,y)
//   { close: true }                                    close the current sub-path
//
// (pptxgenjs also accepts an `arc` curve, but its OOXML arc parametrisation has no
// exact SVG equivalent — use cubic/quadratic for anything that must match across
// both paths.)
//
// Styling mirrors the rect border contract (see ShapeElement):
//   stroke   line colour (hex)
//   strokeW  line width in points (default 1)   — points, to match PPTX line width
//   dash     "dash" | "dot"                      — dashed / dotted stroke
//   fill     optional fill colour for closed shapes (default: no fill)
//   arrowEnd / arrowStart  arrowhead at the path end / start
//            ("triangle" | "arrow" | "stealth" | "diamond" | "oval") — the PPTX
//            arrow types; the browser draws a filled triangle marker for any value.
export default function PathElement({ element: el, scale }) {
  const w = el.w || 0;
  const h = el.h || 0;
  const strokeW = el.strokeW != null ? el.strokeW : 1;
  // The viewBox pins the SVG user space to the box in INCHES, so a width given in
  // points must be converted to inches (1pt = 1/72"). This yields the same on-screen
  // thickness as a rect border of the same strokeW: strokeW * (scale/72) px.
  const strokeInches = strokeW / 72;
  const dashArray =
    el.dash === "dot"
      ? `${strokeInches} ${strokeInches * 2}`
      : el.dash
      ? `${strokeInches * 3} ${strokeInches * 2}`
      : undefined;

  const stroke = hex(el.stroke) || "#000000";
  const fill = el.fill ? hex(el.fill) : "none";
  const d = buildPathD(el.points || []);

  // Marker ids must be unique per element so multiple paths on one slide don't
  // share (and clip to) one another's arrowheads. Derive from the box position.
  const uid = `${Math.round((el.x || 0) * 1000)}_${Math.round((el.y || 0) * 1000)}`;
  const endId = `padEnd-${uid}`;
  const startId = `padStart-${uid}`;

  return (
    <svg
      style={{ ...positionStyle(el, scale), opacity: el.opacity != null ? el.opacity : 1, overflow: "visible" }}
      width={w * scale.x}
      height={h * scale.y}
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
    >
      {(el.arrowEnd || el.arrowStart) && (
        <defs>
          {el.arrowEnd && (
            <marker id={endId} markerUnits="strokeWidth" markerWidth="6" markerHeight="6"
              refX="5.2" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill={stroke} />
            </marker>
          )}
          {el.arrowStart && (
            <marker id={startId} markerUnits="strokeWidth" markerWidth="6" markerHeight="6"
              refX="5.2" refY="3" orient="auto-start-reverse">
              <path d="M0,0 L6,3 L0,6 Z" fill={stroke} />
            </marker>
          )}
        </defs>
      )}
      <path
        d={d}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeInches}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={dashArray}
        markerEnd={el.arrowEnd ? `url(#${endId})` : undefined}
        markerStart={el.arrowStart ? `url(#${startId})` : undefined}
      />
    </svg>
  );
}

// Translate the pptxgenjs-shaped `points` array into an SVG path `d` string.
// Coordinates are the same relative inches used by the viewBox, so no scaling here.
function buildPathD(points) {
  let d = "";
  let started = false;
  for (const p of points) {
    if (p && p.close) {
      d += "Z ";
      continue;
    }
    if (p && p.curve) {
      const c = p.curve;
      if (c.type === "cubic") d += `C ${c.x1} ${c.y1} ${c.x2} ${c.y2} ${p.x} ${p.y} `;
      else if (c.type === "quadratic") d += `Q ${c.x1} ${c.y1} ${p.x} ${p.y} `;
      // arc: no faithful SVG equivalent — skip (see header note).
      started = true;
      continue;
    }
    if (!started || p.moveTo) {
      d += `M ${p.x} ${p.y} `;
      started = true;
    } else {
      d += `L ${p.x} ${p.y} `;
    }
  }
  return d.trim();
}
