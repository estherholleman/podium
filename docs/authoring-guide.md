# Podium Slide Authoring Guide

How to build slides with podium-pptx. Read this before writing your first slide —
it is written to be read by humans and to be pasted into an AI agent's context.

## Coordinate System

- Canvas: **10" wide x 5.625" tall** (16:9)
- All values in **inches**
- Origin (0, 0) is top-left corner
- Colors: 6-char hex **without** `#` (e.g. `"FF6600"` not `"#FF6600"`)

Common content area: `x: 0.5` to `x: 9.5` gives ~0.5" margins on each side.

## Deck Structure

A deck is a folder under `decks/` with an `index.js`:

```js
// decks/my-deck/index.js
import { theme, resolveSlide } from "podium-pptx";
import slide01 from "./slide-01-intro";
import slide02 from "./slide-02-content";

export const name = "My Presentation";          // optional (defaults to folder name)
export const description = "What this is about"; // optional
// export const theme = { ...myCustomTheme };    // optional full theme override

const rawSlides = [slide01, slide02];
export const slides = rawSlides.map((s) => resolveSlide(s, theme));
```

That's the whole registration story — every `decks/*/index.js` exporting `slides`
is discovered automatically by `podium-pptx dev` / `export`.

## Slide Definition Structure

```js
export default {
  id: "unique-id",           // required, unique across deck
  title: "Display Title",    // used in overview mode
  background: "FFFFFF",      // slide background color

  // Option A: explicit elements
  elements: [ /* element objects */ ],

  // Option B: layout preset
  layout: "content",
  layoutProps: { /* depends on preset */ },

  // Optional: extra elements appended after layout resolution
  extraElements: [ /* element objects */ ],
};
```

## Element Types

### text

```js
{ type: "text", x: 0.5, y: 1.0, w: 9.0,
  content: "Hello world",
  fontSize: 14,         // points (default: theme body size, 14pt)
  fontWeight: 400,      // 400 = normal, 600 = semibold, 700 = bold
  fontStyle: "normal",  // "normal" | "italic"
  color: "333333",      // 6-char hex
  align: "left",        // "left" | "center" | "right"
  lineHeight: 1.4,      // multiplier
  opacity: 1,           // 0–1
  letterSpacing: null,   // CSS value (e.g. "0.02em")
  textTransform: null,   // "uppercase" etc.
}
```

- `h` is optional — text auto-sizes vertically if omitted
- `w` is important — determines where text wraps

### shape

```js
{ type: "shape", shapeType: "rect", x: 0, y: 5.585, w: 10, h: 0.04,
  fill: "FF6600",
  borderRadius: 0.04,   // inches, for rounded corners
  opacity: 1,
}
```

- `shapeType`: `"rect"` (default) or `"line"`
- For lines: use a very thin rect (e.g. `h: 0.008` for horizontal, `w: 0.01` for vertical)
- Also supports `line: { color, width }` for actual line rendering
- **Border:** `stroke` (colour), `strokeW` (points, default 1), `dash` (`"dash"` | `"dot"`). Works with or without a `fill`.

### path

Arbitrary line and Bézier geometry — curved arrows, connectors, closed shapes.
Renders in **both** paths: browser SVG and PPTX (via pptxgenjs custom geometry /
`custGeom`), so a real curve exports as a real curve.

```js
{ type: "path", x: 2, y: 1.5, w: 3, h: 1,     // bounding box (inches, absolute on slide)
  stroke: "007A87",       // line colour
  strokeW: 2.5,           // line width in points (default 1)
  dash: "dash",           // "dash" | "dot" (optional)
  fill: "EAF3F4",         // optional — only for closed paths
  arrowEnd: "triangle",   // arrowhead at the path end (optional)
  arrowStart: "triangle", // arrowhead at the path start (optional)
  points: [               // coordinates are RELATIVE to the box (0..w, 0..h, inches)
    { x: 0, y: 1 },                                                   // moveTo (first point)
    { x: 3, y: 0, curve: { type: "cubic", x1: 1, y1: 1, x2: 2, y2: 0 } }, // cubic Bézier to (3,0)
  ],
}
```

`points` vocabulary (identical to pptxgenjs `custGeom`, so both render paths read one array):

| entry | meaning |
|-------|---------|
| `{ x, y }` | first entry = `moveTo`, later entries = straight `lineTo` |
| `{ x, y, moveTo: true }` | start a new sub-path |
| `{ x, y, curve: { type: "cubic", x1, y1, x2, y2 } }` | cubic Bézier to `(x,y)` with two control points |
| `{ x, y, curve: { type: "quadratic", x1, y1 } }` | quadratic Bézier to `(x,y)` with one control point |
| `{ close: true }` | close the current sub-path (needed for a filled shape) |

- `arrowEnd` / `arrowStart` values are pptxgenjs arrow types (`"triangle"`, `"arrow"`, `"stealth"`, `"diamond"`, `"oval"`); the browser draws a filled triangle for any value.
- Use **cubic/quadratic** for anything that must match across both paths. (pptxgenjs also accepts an `arc` curve, but OOXML arcs have no faithful SVG equivalent, so the browser skips them.)
- See `decks/engine-primitives/` for a live example of every variant.

### stack

Flex-column container. Children flow top-to-bottom. Height auto-computed from children.

```js
{
  type: "stack",
  x: 1.0, y: 2.0, w: 3.5,
  fill: "E0F2F1",            // optional background
  borderRadius: 0.06,
  gap: 0.08,                 // inches between children
  align: "center",           // "left" | "center" | "right" — aligns children horizontally
  padding: { top: 0.1, right: 0.15, bottom: 0.1, left: 0.15 },
  // Full 4-sided border (optional) — same contract as rects:
  stroke: "007A87",          // border colour
  strokeW: 1.5,              // border width in points (default 1)
  dash: "dash",              // "dash" | "dot" (optional)
  // Accent borders (optional, each side independent) — for a single-side accent:
  borderLeft: { w: 0.03, color: "FF6600" },
  borderTop: { w: 0.02, color: "002357" },
  // etc.
  children: [
    { type: "text", content: "Title", fontSize: 12, fontWeight: 700 },
    { type: "text", content: "Body text here", fontSize: 9 },
  ],
}
```

Key behaviors:
- Children inherit the stack's width (minus padding). Override with `child.w`.
- Stacks can be nested (stack inside stack).
- During PPTX export, stacks are **flattened**: the engine renders them in a hidden browser, measures the actual pixel positions, and converts children to absolute-positioned elements. This means stack layout is pixel-accurate in export.
- **Use stack when** elements need to flow vertically and you don't want to calculate y-positions manually. Great for cards, callout boxes, grouped content.
- **Use absolute positioning when** you need precise control over a grid/matrix layout or when elements overlap.

### icon

Renders a [Lucide](https://lucide.dev) icon. In PPTX export, pre-rendered to PNG.

```js
{ type: "icon", name: "Anchor", x: 1.0, y: 2.0,
  size: 0.33,        // inches (default 0.33)
  color: "007A87",   // 6-char hex
  strokeWidth: 2,    // pixels
}
```

Icon names are PascalCase Lucide names: `"KeyRound"`, `"Puzzle"`, `"TrendingUp"`, etc.

### image

```js
{ type: "image", x: 0.5, y: 1.0, w: 4.0, h: 3.0,
  src: "/path/to/image.png",   // or data: URL, or imported asset
  sizing: "contain",           // "contain" | "cover"
  borderRadius: 0.06,
  opacity: 1,
  altText: "Description",
}
```

### list

```js
{ type: "list", x: 0.5, y: 1.5, w: 8.0,
  items: ["First point", "Second point", "Third point"],
  bullet: true,          // true = bullet dots, "number" = numbered, false = none
  bulletColor: "FF6600",
  color: "333333",
  fontSize: 14,
  fontWeight: 400,
  lineHeight: 1.5,
  gap: 0.1,              // inches between items
}
```

### table

```js
{ type: "table", x: 0.5, y: 1.5, w: 9.0,
  headers: ["Column 1", "Column 2", "Column 3"],
  rows: [
    ["Cell 1", "Cell 2", "Cell 3"],
    ["Cell 4", "Cell 5", "Cell 6"],
  ],
  fontSize: 14,
  headerFontSize: 14,     // defaults to fontSize
  headerColor: "003049",  // header row background
  color: "6B6B6B",        // cell text color
  firstColColor: "003049", // makes first column bold + this color
}
```

- First column is automatically bold
- Borders between rows are automatic
- Exports as a REAL PowerPoint table — editable, row-aware
- Per-cell styling (fill, text color, bold, fontSize, valign, border, italic) is
  supported via rich cell objects `{ text, options }`; rich header objects work
  the same way

### callout

A pre-styled box with left accent border.

```js
{ type: "callout", x: 0.5, y: 3.0, w: 9.0, h: 0.8,
  content: "Important note here",
  backgroundColor: "E0F2F1",
  borderColor: "007A87",     // left accent
  borderWidth: 3,            // points
  color: "6B6B6B",
  fontSize: 14,
  fontWeight: 400,
  lineHeight: 1.5,
}
```

## Positioning: Stack-First

**The default approach is `stack` elements.** Stacks use CSS flexbox in the browser for layout — the measurement pipeline then captures the actual rendered positions and flattens everything to absolute coordinates for PPTX export. This means you get browser-quality text wrapping and spacing without manual coordinate math.

### Absolute positioning (escape hatch)

Use absolute `x, y` on individual elements only when you need:
- Overlapping elements (e.g. a background shape with text on top)
- Pixel-precise grid layouts where stack flow doesn't work
- Structural elements like grid lines, background shapes, axis labels

### When to use which

| Layout type | Approach |
|---|---|
| Cards, callouts, grouped content | **Stack** — gap/padding handle spacing |
| Multi-column tables | **`table` element** (real pptx table, rich cells for per-cell styling) |
| Grids / matrices | **Absolute shapes for structure, stacks for content** |
| Simple positioned text/shapes | **Absolute** — chrome, axis labels, dividers |

### How it works under the hood

1. Browser renders stacks using CSS flex (gap, padding, alignment all handled natively)
2. Before PPTX export, `measure-slides.js` renders all slides in a hidden 960x540 container
3. `getBoundingClientRect()` captures exact pixel positions of every element
4. Stacks are flattened: background shape + border shape + children with absolute coords
5. pptxgenjs receives only absolute-positioned elements — no layout engine needed

This is why stack-based slides look identical in browser and PPTX: the browser does all the layout work, and the coordinates are captured exactly.

## Layout Presets

Instead of defining `elements[]` directly, use a layout preset:

```js
export default {
  id: "my-slide",
  layout: "content",       // preset name
  layoutProps: {
    title: "Slide Title",
    subtitle: "Optional subtitle",
    bodyElements: [ /* elements, y relative to below the header */ ],
  },
};
```

Available presets (see `decks/demo/` for one slide per preset):

| Preset | Use for | Key props |
|--------|---------|-----------|
| `title` | Dark full-bleed title + subtitle | `title, subtitle` |
| `content` | White slide with title header + body area | `title, subtitle, bodyElements` |
| `section` | Dark section divider | `section, title, subtitle` |
| `twoColumn` | Title + two-column content | `left, right, ratio, gap` |
| `table` | Title + positioned table | `headers, rows, compact` |
| `comparison` | Two columns with divider + bridge statement | `leftLabel, rightLabel, rows, bridge` |
| `cardGrid` | Grid of icon+title+description cards | `cards, columns` |

For fully custom slides, skip presets and define `elements[]` directly.

## Common Patterns

### Card factory

```js
function chip(name, subtitle, accent) {
  return {
    type: "stack",
    fill: "FFFFFF",
    borderLeft: { w: 0.04, color: accent },
    borderRadius: 0.03,
    padding: { top: 0.04, right: 0.1, bottom: 0.04, left: 0.1 },
    gap: 0.01,
    children: [
      { type: "text", content: name, fontSize: 8.5, fontWeight: 700 },
      { type: "text", content: subtitle, fontSize: 7, color: "888888" },
    ],
  };
}
```

### 2x2 matrix / grid layout

Absolute shapes for the grid structure, stacks for the content within each
quadrant. The stacks handle overflow naturally — if content doesn't fit, you'll
see it in the browser preview immediately.

```js
// Background quadrants (absolute shapes)
{ type: "shape", x: GRID_X, y: GRID_Y, w: HALF_W, h: HALF_H, fill: "F0F2F5" },
// Grid lines
{ type: "shape", x: GRID_X + HALF_W, y: GRID_Y, w: 0.01, h: GRID_H, fill: "E0E0E0" },
// Content per quadrant (stacks — browser handles spacing)
{ type: "stack", x: GRID_X, y: GRID_Y, w: HALF_W, padding: 0.1, gap: 0.06,
  children: [ { type: "text", content: "Quadrant label", fontSize: 10, fontWeight: 700 } ] },
```

### Shared chrome

For a consistent header (kicker + title + accent bar) across a deck, write a
`chrome(title)` helper in your deck folder that returns the header elements plus
the `bodyY` where content should start, and spread it into each slide's elements.

## Gotchas

1. **Colors without #**: All color values are 6-char hex without the hash. `"FF6600"` not `"#FF6600"`.
2. **Stack height is auto**: You can't set `h` on a stack — it computes from children. This is a feature (no overflow) but means you can't force a fixed height.
3. **No rotation in PPTX**: `rotate` works in browser preview but is not exported.
4. **Icon names are PascalCase**: Match the Lucide icon name exactly, e.g. `"TrendingUp"` not `"trending-up"`.
5. **PPTX text wrapping differs slightly from browser**: The measurement step helps, but font metrics aren't identical. Small deviations are normal.

## Known Limitations & Ideas

- **`grid` element type** — stacks handle vertical flow; a native multi-column
  grid would remove the manual x/y per quadrant in matrix slides.
- **Overflow warnings** — stacks clip silently; a dev-mode warning when children
  exceed available space would catch problems earlier.
- **HMR slide position** — editing a slide file can reset the presentation to
  slide 1; preserving the current index would save clicking.
- **Slide-level validation** — a dev warning when an element extends beyond the
  10" x 5.625" canvas.
