// Maps slide config elements to pptxgenjs API calls
// Coordinates pass through (inches → inches), colors pass through (6-char hex)
import PptxGenJS from "pptxgenjs";

// Font used inside the exported PPTX. Arial is the safe default: available on
// every Office install, so the file renders identically wherever it's opened.
// Centralised here so every exported text/table/list/callout uses the same face.
const PPTX_FONT = "Arial";

// Render a single element onto a pptx slide
export function renderElement(pptxSlide, el) {
  switch (el.type) {
    case "text":
      return renderText(pptxSlide, el);
    case "shape":
      return renderShape(pptxSlide, el);
    case "list":
      return renderList(pptxSlide, el);
    case "callout":
      return renderCallout(pptxSlide, el);
    case "table":
      return renderTable(pptxSlide, el);
    case "icon":
      return renderIcon(pptxSlide, el);
    case "image":
      return renderImage(pptxSlide, el);
    case "path":
      return renderPath(pptxSlide, el);
    default:
      console.warn(`PPTX: Unknown element type "${el.type}"`);
  }
}

function renderText(slide, el) {
  const baseFontSize = el.fontSize || 14;
  const baseColor = el.color || "000000";
  const baseBold = (el.fontWeight || 400) >= 600;
  const baseItalic = el.fontStyle === "italic";

  const opts = {
    x: el.x,
    y: el.y,
    w: el.w,
    fontSize: baseFontSize,
    fontFace: PPTX_FONT,
    color: baseColor,
    bold: baseBold,
    italic: baseItalic,
    align: el.align || "left",
    valign: el.valign || "top",
    lineSpacingMultiple: el.lineHeight || 1.4,
    margin: 0,
    transparency: el.opacity != null ? Math.round((1 - el.opacity) * 100) : 0,
  };

  if (el.textTransform === "uppercase") {
    opts.isTextBox = true;
  }

  if (el.h != null) {
    opts.h = el.h;
    opts.shrinkText = true;
  } else {
    opts.autoFit = true;
  }

  // Rich text: content is an array of { text, fontWeight?, fontStyle?, color? }
  if (Array.isArray(el.content)) {
    // Merge standalone \n runs into preceding text for clean PPTX line breaks
    const merged = [];
    for (const run of el.content) {
      if (run.text === "\n" && merged.length > 0) {
        merged[merged.length - 1] = {
          ...merged[merged.length - 1],
          text: merged[merged.length - 1].text + "\n",
        };
      } else if (run.text !== "\n") {
        merged.push({ ...run });
      }
    }
    const runs = merged.map(run => ({
      text: run.text,
      options: {
        fontSize: run.fontSize || baseFontSize,
        fontFace: PPTX_FONT,
        color: run.color || baseColor,
        bold: run.fontWeight != null ? run.fontWeight >= 600 : baseBold,
        italic: run.fontStyle != null ? run.fontStyle === "italic" : baseItalic,
      },
    }));
    const { bold: _b, italic: _i, ...runOpts } = opts;
    slide.addText(runs, runOpts);
    return;
  }

  const content = el.textTransform === "uppercase" ? (el.content || "").toUpperCase() : el.content;
  slide.addText(content || "", { ...opts });
}

function renderShape(slide, el) {
  if (el.shapeType === "line") {
    // Vertical line
    if ((el.w || 0) < 0.01) {
      slide.addShape("rect", {
        x: el.x,
        y: el.y,
        w: 0.01,
        h: el.h || 0,
        fill: { color: el.line?.color || el.fill || "CCCCCC" },
        line: { width: 0 },
      });
    } else {
      // Horizontal line
      slide.addShape("rect", {
        x: el.x,
        y: el.y,
        w: el.w || 0,
        h: 0.01,
        fill: { color: el.line?.color || el.fill || "CCCCCC" },
        line: { width: 0 },
      });
    }
    return;
  }

  const opts = {
    x: el.x,
    y: el.y,
    w: el.w,
    h: el.h,
  };

  if (el.fill) {
    opts.fill = { color: el.fill };
  }

  if (el.borderRadius && el.borderRadius > 0) {
    opts.rectRadius = el.borderRadius;
  }

  if (el.opacity != null) {
    opts.fill = opts.fill || {};
    opts.fill.transparency = Math.round((1 - el.opacity) * 100);
  }

  // Optional border (stroke = colour, strokeW = points, dash = dashed/dotted).
  if (el.stroke) {
    opts.line = {
      color: el.stroke,
      width: el.strokeW != null ? el.strokeW : 1,
      dashType: el.dash === "dot" ? "sysDot" : el.dash ? "dash" : "solid",
    };
    if (!opts.fill) opts.fill = { type: "none" };
  }

  slide.addShape(el.borderRadius ? "roundRect" : "rect", opts);
}

// Path / curve primitive — maps to a PPTX custom-geometry shape (custGeom).
//
// pptxgenjs custGeom is the most faithful native mapping the library can express:
// its `points` array supports moveTo / line / cubic Bézier / quadratic Bézier /
// close — the exact vocabulary the browser SVG path renders (PathElement). Because
// the deck's `points` are already in that shape (coordinates RELATIVE to the box,
// in inches), they pass straight through: no polyline approximation, true curves in
// both paths. Arrowheads use pptxgenjs's native line arrow types (arrowEnd/Start).
function renderPath(slide, el) {
  const points = el.points || [];
  if (points.length === 0) return;

  const line = {
    color: el.stroke || "000000",
    width: el.strokeW != null ? el.strokeW : 1,
    dashType: el.dash === "dot" ? "sysDot" : el.dash ? "dash" : "solid",
  };
  if (el.arrowEnd) line.endArrowType = el.arrowEnd === true ? "triangle" : el.arrowEnd;
  if (el.arrowStart) line.beginArrowType = el.arrowStart === true ? "triangle" : el.arrowStart;

  const opts = {
    x: el.x,
    y: el.y,
    w: el.w,
    h: el.h,
    points,
    line,
    // A closed path can carry a fill; an open curve stays fill-less.
    fill: el.fill ? { color: el.fill } : { type: "none" },
  };
  if (el.fill && el.opacity != null) {
    opts.fill.transparency = Math.round((1 - el.opacity) * 100);
  }

  slide.addShape("custGeom", opts);
}

function renderList(slide, el) {
  if (!el.items || el.items.length === 0) return;

  const textItems = el.items.map((item, i) => {
    const prefix = el.bullet === "number" ? `${i + 1}. ` : "\u2022 ";
    return {
      text: (el.bullet !== false ? prefix : "") + item,
      options: {
        fontSize: el.fontSize || 14,
        color: el.color || "000000",
        lineSpacingMultiple: el.lineHeight || 1.5,
        bullet: false, // we handle bullets in text
        breakLine: i < el.items.length - 1,
      },
    };
  });

  slide.addText(textItems, {
    x: el.x,
    y: el.y,
    w: el.w,
    h: el.h,
    margin: 0,
    fontFace: PPTX_FONT,
    valign: "top",
  });
}

function renderCallout(slide, el) {
  // Background shape
  slide.addShape("roundRect", {
    x: el.x,
    y: el.y,
    w: el.w,
    h: el.h,
    fill: { color: el.backgroundColor || "E0F2F1" },
    rectRadius: 0.08,
    line: { width: 0 },
  });

  // Left border accent
  slide.addShape("rect", {
    x: el.x,
    y: el.y,
    w: 0.03,
    h: el.h,
    fill: { color: el.borderColor || "007A87" },
    line: { width: 0 },
  });

  // Text
  slide.addText(el.content || "", {
    x: el.x + 0.1,
    y: el.y,
    w: el.w - 0.15,
    h: el.h,
    fontSize: el.fontSize || 14,
    fontFace: PPTX_FONT,
    color: el.color || "6B6B6B",
    bold: (el.fontWeight || 400) >= 600,
    lineSpacingMultiple: el.lineHeight || 1.5,
    margin: [0.08, 0.05, 0.08, 0.05],
    valign: "middle",
  });
}

function renderTable(slide, el) {
  const rows = [];
  const rowBorder = [null, null, { pt: 0.5, color: el.rowBorderColor || "F7F8FA" }, null];

  // Header row — supports both plain strings and rich { text, options } cells
  if (el.headers) {
    rows.push(
      el.headers.map((h) => {
        const headerDefaults = {
          bold: true,
          color: el.headerColor || "003049",
          fontSize: el.headerFontSize || el.fontSize || 12,
          border: [null, null, { pt: 1.5, color: el.headerBorderColor || "003049" }, null],
        };
        if (typeof h === "object" && h !== null && h.text != null) {
          return { text: h.text, options: { ...headerDefaults, ...h.options } };
        }
        return { text: h, options: headerDefaults };
      })
    );
  }

  // Data rows — supports both plain strings and rich { text, options } cells
  for (const row of el.rows || []) {
    rows.push(
      row.map((cell, ci) => {
        if (typeof cell === "object" && cell !== null && cell.text != null) {
          const { dividerBottom, ...rest } = cell.options || {};
          const border = dividerBottom
            ? [rowBorder[0], rowBorder[1], { pt: 1.25, color: dividerBottom }, rowBorder[3]]
            : rowBorder;
          return {
            text: cell.text,
            options: {
              fontSize: el.fontSize || 12,
              color: el.color || "6B6B6B",
              border,
              ...rest,
            },
          };
        }
        return {
          text: cell,
          options: {
            color: ci === 0 ? (el.firstColColor || "003049") : (el.color || "6B6B6B"),
            bold: ci === 0,
            fontSize: el.fontSize || 12,
            border: rowBorder,
          },
        };
      })
    );
  }

  if (rows.length > 0) {
    // Cell margin (inches) — overridable via cellPadY/cellPadX for dense tables.
    const mY = el.cellPadY != null ? el.cellPadY : 0.04;
    const mX = el.cellPadX != null ? el.cellPadX : 0.08;
    const opts = {
      x: el.x,
      y: el.y,
      w: el.w,
      fontFace: PPTX_FONT,
      margin: [mY, mX, mY, mX],
    };
    if (el.h != null) opts.h = el.h;
    if (el.colW) opts.colW = el.colW;
    opts.autoPage = false;
    slide.addTable(rows, opts);
  }
}

function renderIcon(slide, el) {
  // Icons are rendered as a colored circle placeholder with the icon name
  // For proper SVG-to-PNG conversion, a canvas-based approach would be needed
  // For now, render as a small text placeholder
  const size = el.size || 0.33;
  slide.addText(el.name ? el.name.charAt(0) : "?", {
    x: el.x,
    y: el.y,
    w: size,
    h: size,
    fontSize: Math.round(size * 24),
    fontFace: PPTX_FONT,
    color: el.color || "007A87",
    align: "center",
    valign: "middle",
    margin: 0,
  });
}

function renderImage(slide, el) {
  if (!el.src) return;

  const opts = {
    x: el.x,
    y: el.y,
    w: el.w,
    h: el.h,
    sizing: { type: el.sizing === "cover" ? "cover" : "contain", w: el.w, h: el.h },
  };

  if (el.src.startsWith("data:")) {
    opts.data = el.src;
  } else {
    opts.path = el.src;
  }

  slide.addImage(opts);
}
