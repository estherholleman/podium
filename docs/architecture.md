# Architecture

Why podium is shaped the way it is. Useful if you want to modify the engine —
or build something like it.

## The core idea: slides are data

A slide in podium is a plain JavaScript object — an element tree:

```js
{ type: "text", content: "Q3 results", fontSize: 22, fontWeight: 700 }
{ type: "stack", children: [ chip("A"), chip("B") ] }
{ type: "shape", shapeType: "rect", x: 0, y: 5.58, w: 10, h: 0.04, fill: "E4572E" }
```

Nothing on a slide is imperative drawing code. This single decision buys
everything else:

- The **browser preview** is just a React component tree rendered from the data.
- The **PPTX export** is just a second interpreter over the same data.
- An **AI agent** can author slides without seeing pixels, because writing
  slides means writing data structures.

A useful mental model: building a deck is two jobs that feel like one.
**Deciding** (what goes on which slide, in what order, at what detail) is
judgment — a human or an AI does it. **Rendering** (given the content, measure
and position everything, emit PPTX) is mechanical — podium does exactly this
half, and nothing more.

## The hard problem: layout

PowerPoint has no layout engine — every object sits at absolute coordinates.
Browsers have an excellent layout engine. Podium's answer: **let the browser do
layout, then measure it.**

The export pipeline (`src/export/`):

1. **Render** — all slides are rendered by React into a hidden 960x540px
   container (96 DPI, so 1 inch = 96px).
2. **Measure** — `measure-slides.js` walks the DOM, reading
   `getBoundingClientRect()` for every element. Stack elements (flexbox
   containers) are **flattened**: the stack becomes a background rect + border
   shape, and its children become absolutely-positioned elements at their
   measured coordinates.
3. **Generate** — `pptx-renderer.js` maps each (now absolute) element to
   pptxgenjs calls: `addText`, `addShape`, `addTable`, `addImage`, custom
   geometry for paths. Output: a real `.pptx` where everything is editable.

This is why preview and export match: the export doesn't approximate the
layout, it *records* it.

The consequence: any export path needs a real browser engine. "Headless" means
no UI and no manual steps — not no browser.

## The pieces

```
bin/podium-pptx.mjs    CLI: dev / list / export
src/
  engine/              React renderers: SlideRenderer + one component per element type
  export/              measure-slides, pptx-renderer, exportToPptx orchestration
  layouts/             layout presets (title, content, cardGrid, ...) — functions
                       (props, theme) -> element tree
  theme.js             default theme: semantic colors, fonts, canvas size
  node/
    vite.mjs           shared Vite config + the virtual deck registry
    browser.mjs        Playwright driver
    core.mjs           headless harness: vite server + Chromium -> pptx/png
  App.jsx              deck picker, presenter UI, chrome-free ?print=N view
  headless/main.jsx    the automation page: window.__podiumHeadless API host
index.html             app entry     -> src/main.jsx
headless.html          headless entry -> src/headless/main.jsx
decks/                 example decks (a consumer repo has this same folder)
golden/                fixture-based render/export regression tests
```

## Decks are the consumer's; the engine is the package's

Decks never live inside the package. `podium-pptx dev` discovers them from the
*calling repo's* `decks/` directory and generates the registry as a Vite virtual
module (`virtual:podium-decks` in `src/node/vite.mjs`). Deck files import
`podium-pptx` (aliased to the running package's source), which keeps exactly one
engine version in play. The deck-facing API is deliberately tiny: `theme`,
`resolveSlide`, and plain data.

## The headless harness

`src/node/core.mjs` boots an ephemeral Vite dev server on a random port, drives
headless Chromium (Playwright) at a pinned 1280x720 viewport, and talks to
`/headless.html` — a page that mounts no UI and exposes:

- `window.__podiumHeadless.decks` — registry metadata
- `window.__podiumHeadless.exportBase64(key)` — the full measure→pptxgenjs
  pipeline, returning the PPTX as base64

Per-slide PNGs come from the same page's `?deck=X&print=N` chrome-free print
view — the identical component the interactive app uses, so screenshots can't
drift from what users see. Wait conditions before each screenshot: network
idle → `document.fonts` loaded → 200ms settle.

## The golden oracle

`golden/` holds committed fixtures (per-slide PNGs + a PPTX per deck).
`npm run golden:capture` re-exports every deck; `npm run golden:compare` diffs
candidate against fixture:

- **PNGs** — strict pixel diff (custom zlib-based PNG decode, no deps)
- **PPTX** — unzip + extract element geometry from the XML, compare positions

This is what makes the engine safe to refactor — and safe to hand to an AI
agent: if the fixtures still pass, the render contract held.
