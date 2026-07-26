// Hidden slide renderer for PPTX export measurement.
// Renders at a fixed 960x540 px (96 px/inch) so measurements are
// deterministic and independent of the user's viewport.
import { ELEMENT_MAP } from "./SlideRenderer";

const PX_PER_INCH = 96;

function parsePadding(padding, ppi) {
  if (padding == null) return "0px";
  if (typeof padding === "number") return `${padding * ppi}px`;
  // { top, right, bottom, left } — all in inches
  const t = (padding.top || 0) * ppi;
  const r = (padding.right || 0) * ppi;
  const b = (padding.bottom || 0) * ppi;
  const l = (padding.left || 0) * ppi;
  return `${t}px ${r}px ${b}px ${l}px`;
}

export default function MeasurementRenderer({ slide, theme }) {
  const scale = { x: PX_PER_INCH, y: PX_PER_INCH };
  const bg = slide.background ? `#${slide.background}` : "#FFFFFF";
  const fontFamily = theme?.fonts?.heading || "system-ui, sans-serif";
  const isFlow = slide.flow === true;

  const innerStyle = {
    width: 960,
    height: 540,
    position: "relative",
    backgroundColor: bg,
    fontFamily,
    overflow: "hidden",
    boxSizing: "border-box",
    // Flow slides use flex column layout
    ...(isFlow
      ? {
          display: "flex",
          flexDirection: "column",
          gap: (slide.gap || 0) * PX_PER_INCH,
          padding: parsePadding(slide.padding, PX_PER_INCH),
        }
      : {}),
  };

  // Recursive renderer supporting nested stacks
  function renderChild(child, ci) {
    const C = ELEMENT_MAP[child.type];
    if (!C) return null;
    const props = { element: child, scale, theme };
    if (child.type === "stack") {
      props.renderElement = renderChild;
    }
    return <C {...props} />;
  }

  return (
    <div data-slide-container="" style={innerStyle}>
      {(slide.elements || []).map((el, i) => {
        const Component = ELEMENT_MAP[el.type];
        if (!Component) {
          return <div key={i} data-element-idx={i} />;
        }
        const props = { element: el, scale, theme };
        if (el.type === "stack") {
          props.renderElement = renderChild;
        }
        return (
          <div key={i} data-element-idx={i} style={{ display: "contents" }}>
            <Component {...props} />
          </div>
        );
      })}
    </div>
  );
}
