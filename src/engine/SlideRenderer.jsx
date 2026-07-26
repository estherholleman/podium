import { useRef, useState, useEffect } from "react";
import TextElement from "./elements/TextElement";
import ShapeElement from "./elements/ShapeElement";
import ListElement from "./elements/ListElement";
import ImageElement from "./elements/ImageElement";
import TableElement from "./elements/TableElement";
import IconElement from "./elements/IconElement";
import CalloutElement from "./elements/CalloutElement";
import StackElement from "./elements/StackElement";
import PathElement from "./elements/PathElement";

export const ELEMENT_MAP = {
  text: TextElement,
  shape: ShapeElement,
  list: ListElement,
  image: ImageElement,
  table: TableElement,
  icon: IconElement,
  callout: CalloutElement,
  stack: StackElement,
  path: PathElement,
};

// Slide canvas: 10" x 5.625" (16:9)
const SLIDE_W = 10;
const SLIDE_H = 5.625;
const ASPECT = SLIDE_W / SLIDE_H; // 1.7778

export default function SlideRenderer({ slide, theme }) {
  const outerRef = useRef(null);
  const [dims, setDims] = useState({ w: 960, h: 540, s: 96 });

  useEffect(() => {
    if (!outerRef.current) return;

    const measure = () => {
      const rect = outerRef.current.getBoundingClientRect();
      // Fit 16:9 slide into available space (letterbox)
      let w, h;
      if (rect.width / rect.height > ASPECT) {
        // Container is wider than 16:9 — constrain by height
        h = rect.height;
        w = h * ASPECT;
      } else {
        // Container is taller than 16:9 — constrain by width
        w = rect.width;
        h = w / ASPECT;
      }
      // Single uniform scale: pixels per inch
      const s = w / SLIDE_W;
      setDims({ w, h, s });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(outerRef.current);
    return () => observer.disconnect();
  }, []);

  const bg = slide.background ? `#${slide.background}` : "#FFFFFF";
  const fontFamily = theme?.fonts?.heading || "system-ui, sans-serif";

  // Uniform scale for both axes
  const scale = { x: dims.s, y: dims.s };

  return (
    <div
      ref={outerRef}
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#000",
      }}
    >
      <div
        style={{
          width: dims.w,
          height: dims.h,
          position: "relative",
          backgroundColor: bg,
          fontFamily,
          overflow: "hidden",
          flexShrink: 0,
          boxSizing: "border-box",
          ...(slide.flow
            ? {
                display: "flex",
                flexDirection: "column",
                gap: (slide.gap || 0) * scale.y,
                padding: formatPadding(slide.padding, scale),
              }
            : {}),
        }}
      >
        {(slide.elements || []).map((el, i) =>
          renderEl(el, i, scale, theme)
        )}
      </div>
    </div>
  );
}

// Recursive element renderer — supports nested stacks by passing itself
function renderEl(el, key, scale, theme) {
  const Component = ELEMENT_MAP[el.type];
  if (!Component) return null;
  const props = { key, element: el, scale, theme };
  if (el.type === "stack") {
    props.renderElement = (child, ci) => renderEl(child, ci, scale, theme);
  }
  return <Component {...props} />;
}

function formatPadding(padding, scale) {
  if (padding == null) return undefined;
  if (typeof padding === "number") return padding * scale.y;
  const t = (padding.top || 0) * scale.y;
  const r = (padding.right || 0) * scale.x;
  const b = (padding.bottom || 0) * scale.y;
  const l = (padding.left || 0) * scale.x;
  return `${t}px ${r}px ${b}px ${l}px`;
}
