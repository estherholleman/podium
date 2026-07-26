// Measurement pipeline: renders slides in a hidden DOM container,
// measures element positions via getBoundingClientRect(), and returns
// resolved slide configs with absolute coordinates for pptxgenjs.
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import MeasurementRenderer from "../engine/MeasurementRenderer";

const PX_PER_INCH = 96;

// Headroom (inches) added to a measured text height before export. Guards
// against PowerPoint's "shrink text on overflow" (normAutofit) kicking in over
// a sub-pixel rounding difference between the browser measurement and PPT.
const TEXT_HEIGHT_HEADROOM_IN = 0.02;

// Element types that render text into a box pptxgenjs sizes from `h`. When one
// of these is positioned by hand without an authored height, the height must be
// supplied (measured) or the box exports at cy=0 — a "flat" textbox that shows
// its content but can't be edited until you drag it open. Pure graphics
// (shape/image/icon/line) and self-sizing types (table/stack) are excluded.
const TEXT_BEARING_TYPES = new Set(["text", "list", "callout"]);

/**
 * Render every slide in a hidden 960x540 container, measure positions,
 * and return slides whose elements all carry absolute x/y/w/h (inches).
 */
export async function measureSlides(slides, theme) {
  const container = document.createElement("div");
  container.style.cssText =
    "position:fixed;left:-9999px;top:0;width:960px;height:540px;overflow:hidden;pointer-events:none;";
  document.body.appendChild(container);

  const root = createRoot(container);

  try {
    // Wait for web fonts so text wrapping matches the preview
    await document.fonts.ready;

    const resolved = [];
    for (const slide of slides) {
      resolved.push(measureSlide(root, container, slide, theme));
    }
    return resolved;
  } finally {
    root.unmount();
    document.body.removeChild(container);
  }
}

function measureSlide(root, container, slide, theme) {
  // Render synchronously so the DOM is fully populated before we measure
  flushSync(() => {
    root.render(createElement(MeasurementRenderer, { slide, theme }));
  });

  const slideEl = container.querySelector("[data-slide-container]");
  if (!slideEl) return slide;

  const containerRect = slideEl.getBoundingClientRect();
  const elements = slide.elements || [];

  // Check for flow content overflow
  if (slide.flow) {
    const contentHeight = slideEl.scrollHeight;
    if (contentHeight > 540) {
      console.warn(
        `Slide "${slide.id}": flow content (${(contentHeight / PX_PER_INCH).toFixed(2)}") exceeds slide height (5.625")`
      );
    }
  }

  const resolvedElements = [];

  for (let i = 0; i < elements.length; i++) {
    const el = elements[i];

    // Elements with explicit x/y keep their original coordinates.
    // Stacks are always measured (they need flattening for PPTX).
    if (el.x != null && el.y != null && el.type !== "stack") {
      // Text positioned by hand but without an authored height still needs a
      // real box: without `h` the PPTX renderer omits the height and pptxgenjs
      // exports the shape at cy=0, producing a "flat" textbox that shows its
      // content but can't be edited until you drag it open. Capture the measured
      // height here so it exports at the size shown in preview.
      if (el.h == null && TEXT_BEARING_TYPES.has(el.type)) {
        const node = slideEl.querySelector(`[data-element-idx="${i}"]`)?.firstElementChild;
        if (node) {
          const h = node.getBoundingClientRect().height / PX_PER_INCH;
          resolvedElements.push({ ...el, h: h + TEXT_HEIGHT_HEADROOM_IN });
          continue;
        }
      }
      resolvedElements.push({ ...el });
      continue;
    }

    const wrapper = slideEl.querySelector(`[data-element-idx="${i}"]`);
    const node = wrapper?.firstElementChild;
    if (!node) {
      resolvedElements.push({ ...el });
      continue;
    }

    if (el.type === "stack") {
      // Flatten stack into background shape + children with absolute coords
      resolvedElements.push(...flattenStack(el, node, containerRect));
    } else {
      const rect = node.getBoundingClientRect();
      resolvedElements.push({
        ...el,
        x: (rect.left - containerRect.left) / PX_PER_INCH,
        y: (rect.top - containerRect.top) / PX_PER_INCH,
        w: rect.width / PX_PER_INCH,
        h: rect.height / PX_PER_INCH,
      });
    }
  }

  return { ...slide, elements: resolvedElements };
}

/**
 * Flatten a stack element into PPTX-friendly flat elements:
 *   [background shape, optional border accent shape, ...children with absolute coords]
 */
function flattenStack(el, node, containerRect) {
  const rect = node.getBoundingClientRect();
  const x = (rect.left - containerRect.left) / PX_PER_INCH;
  const y = (rect.top - containerRect.top) / PX_PER_INCH;
  const w = rect.width / PX_PER_INCH;
  const h = rect.height / PX_PER_INCH;

  const result = [];

  // Background shape — drawn when the stack has a fill OR a full 4-sided border.
  // A full border (stroke/strokeW/dash) uses the same contract as rects and rides
  // on this backing shape, so a stack can now carry a real outline (previously it
  // could only fake one with panel-fill + a coloured left-accent).
  if (el.fill || el.stroke) {
    const bg = {
      type: "shape",
      x,
      y,
      w,
      h,
      borderRadius: el.borderRadius || 0,
    };
    if (el.fill) bg.fill = el.fill;
    if (el.stroke) {
      bg.stroke = el.stroke;
      if (el.strokeW != null) bg.strokeW = el.strokeW;
      if (el.dash) bg.dash = el.dash;
    }
    result.push(bg);
  }

  // Left border accent (thin rect, same pattern as renderCallout in pptx-renderer)
  if (el.borderLeft) {
    result.push({
      type: "shape",
      x,
      y,
      w: el.borderLeft.w || 0.02,
      h,
      fill: el.borderLeft.color,
    });
  }

  // Measure direct children only (not nested stack children)
  const childNodes = node.querySelectorAll(":scope > [data-stack-child]");
  const children = el.children || [];

  for (let ci = 0; ci < children.length; ci++) {
    const childNode = childNodes[ci]?.firstElementChild;
    if (!childNode) continue;

    const child = children[ci];

    if (child.type === "stack") {
      // Recursively flatten nested stacks
      result.push(...flattenStack(child, childNode, containerRect));
    } else {
      const childRect = childNode.getBoundingClientRect();
      result.push({
        ...child,
        x: (childRect.left - containerRect.left) / PX_PER_INCH,
        y: (childRect.top - containerRect.top) / PX_PER_INCH,
        w: childRect.width / PX_PER_INCH,
        h: childRect.height / PX_PER_INCH,
      });
    }
  }

  // Coalesce consecutive text elements with matching style into single
  // rich-text elements so they export as one PPTX text box.
  return coalesceTexts(result);
}

/**
 * Merge consecutive text elements that share visual styling into a single
 * rich-text element. Text under the same heading/sub-heading in a stack
 * automatically becomes one PPTX text box instead of many individual boxes.
 *
 * Merge discriminators (must all match):
 *   - same fontSize
 *   - same lineHeight
 *   - same fontStyle (prevents italic subtitles merging with body text)
 *   - neither uses textTransform
 *
 * Non-text elements (shapes, lists, nested stacks) act as natural boundaries.
 */
function coalesceTexts(elements) {
  const out = [];
  let i = 0;
  while (i < elements.length) {
    if (elements[i].type !== "text") {
      out.push(elements[i]);
      i++;
      continue;
    }
    const anchor = elements[i];
    const group = [anchor];
    let j = i + 1;
    while (j < elements.length && canMergeText(anchor, elements[j])) {
      group.push(elements[j]);
      j++;
    }
    out.push(group.length > 1 ? mergeTextGroup(group) : group[0]);
    i = j;
  }
  return out;
}

function canMergeText(a, b) {
  return (
    b.type === "text" &&
    a.fontSize === b.fontSize &&
    (a.lineHeight || 1.4) === (b.lineHeight || 1.4) &&
    !a.textTransform &&
    !b.textTransform
  );
}

function mergeTextGroup(group) {
  const first = group[0];
  const last = group[group.length - 1];
  const runs = [];
  for (let i = 0; i < group.length; i++) {
    if (i > 0) runs.push({ text: "\n" });
    const el = group[i];
    if (Array.isArray(el.content)) {
      runs.push(...el.content);
    } else if (el.content != null) {
      runs.push({
        text: String(el.content),
        fontWeight: el.fontWeight,
        fontStyle: el.fontStyle,
        color: el.color,
      });
    }
  }
  return {
    type: "text",
    x: first.x,
    y: first.y,
    w: first.w,
    h: (last.y + (last.h || 0)) - first.y,
    content: runs,
    fontSize: first.fontSize,
    color: first.color,
    lineHeight: first.lineHeight,
  };
}
