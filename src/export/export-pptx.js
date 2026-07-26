// Export presentation to PPTX — triggered from browser, downloads file
import PptxGenJS from "pptxgenjs";
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import * as LucideIcons from "lucide-react";
import { renderElement } from "./pptx-renderer";
import { measureSlides } from "./measure-slides";

export async function exportToPptx(slides, { title = "Presentation", theme, returnBase64 = false } = {}) {
  // Measure flow/stack elements via hidden DOM render so the PPTX
  // receives absolute coordinates that match the browser preview.
  const resolvedSlides = await measureSlides(slides, theme);

  // Pre-render Lucide icons to PNG data URLs so they export as images
  const iconMap = await preRenderIcons(resolvedSlides);
  const exportSlides = resolvedSlides.map((slide) => ({
    ...slide,
    elements: (slide.elements || []).map((el) => {
      if (el.type !== "icon" || !el.name) return el;
      const key = `${el.name}|${el.color || "007A87"}|${el.opacity != null ? el.opacity : 1}`;
      const dataUrl = iconMap.get(key);
      if (!dataUrl) return el;
      const size = el.size || 0.33;
      return { type: "image", x: el.x, y: el.y, w: size, h: size, src: dataUrl };
    }),
  }));

  const pptx = new PptxGenJS();

  // Set presentation properties
  pptx.defineLayout({ name: "CUSTOM_16x9", width: 10, height: 5.625 });
  pptx.layout = "CUSTOM_16x9";
  pptx.title = title;

  for (const slide of exportSlides) {
    const pptxSlide = pptx.addSlide();

    // Slide background
    if (slide.background) {
      pptxSlide.background = { color: slide.background };
    }

    // Handle component-only slides (no elements[])
    if (!slide.elements || slide.elements.length === 0) {
      if (slide.component) {
        // Placeholder for custom component slides
        pptxSlide.addText(
          [
            { text: slide.title || "Custom Slide", options: { fontSize: 24, bold: true, color: "666666" } },
            { text: "\nCustom slide — see React preview for full rendering", options: { fontSize: 14, color: "999999" } },
          ],
          { x: 1, y: 2, w: 8, h: 2, align: "center", valign: "middle", margin: 0 }
        );
        console.warn(`PPTX: Slide "${slide.id}" has component but no elements[] — exported as placeholder`);
      }
      continue;
    }

    // Render each element
    for (const el of slide.elements) {
      try {
        renderElement(pptxSlide, el);
      } catch (err) {
        console.error(`PPTX: Error rendering element on slide "${slide.id}":`, err);
      }
    }
  }

  // Headless path: return the deck as a base64 string (for scripted/CLI export)
  // instead of triggering a browser download.
  if (returnBase64) {
    return await pptx.write({ outputType: "base64" });
  }

  // Trigger download
  await pptx.writeFile({ fileName: `${title.replace(/[^a-zA-Z0-9-_ ]/g, "")}.pptx` });
}

/**
 * Render all unique Lucide icons used across slides to PNG data URLs.
 * Each icon is rendered to the DOM as an SVG, serialized, then drawn
 * onto a canvas for PNG conversion.
 */
async function preRenderIcons(slides) {
  const iconSet = new Map();
  for (const slide of slides) {
    for (const el of slide.elements || []) {
      if (el.type === "icon" && el.name) {
        const opacity = el.opacity != null ? el.opacity : 1;
        const key = `${el.name}|${el.color || "007A87"}|${opacity}`;
        if (!iconSet.has(key)) {
          iconSet.set(key, { name: el.name, color: el.color || "007A87", strokeWidth: el.strokeWidth || 2, opacity });
        }
      }
    }
  }

  if (iconSet.size === 0) return new Map();

  const container = document.createElement("div");
  container.style.cssText = "position:fixed;left:-9999px;top:0;";
  document.body.appendChild(container);

  const result = new Map();

  for (const [key, { name, color, strokeWidth, opacity }] of iconSet) {
    const Icon = LucideIcons[name];
    if (!Icon) continue;

    // Render icon to DOM at high resolution for sharp export
    const PX = 288;
    const wrapper = document.createElement("div");
    container.appendChild(wrapper);
    const root = createRoot(wrapper);
    flushSync(() => {
      root.render(createElement(Icon, { size: PX, color: `#${color}`, strokeWidth }));
    });

    const svgEl = wrapper.querySelector("svg");
    if (svgEl) {
      let svgString = new XMLSerializer().serializeToString(svgEl);
      // Bake opacity into SVG so the PNG has transparent pixels
      if (opacity < 1) {
        svgString = svgString.replace("<svg", `<svg opacity="${opacity}"`);
      }
      try {
        result.set(key, await svgToPng(svgString, PX));
      } catch (err) {
        console.warn(`PPTX: Failed to render icon "${name}":`, err);
      }
    }

    root.unmount();
  }

  document.body.removeChild(container);
  return result;
}

function svgToPng(svgString, size) {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");

    const img = new Image();
    const blob = new Blob([svgString], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);

    img.onload = () => {
      ctx.drawImage(img, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("SVG render failed"));
    };
    img.src = url;
  });
}
