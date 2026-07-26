# Golden render/export fixtures

Committed reference output for the example decks: per-slide PNGs + a PPTX per
deck, captured by the headless core. The oracle that makes engine refactors —
human or AI — safe: if the fixtures still pass, the render contract held.

```bash
npm run golden:capture     # re-export every deck into golden/fixtures/
npm run golden:compare -- out/candidate   # diff a candidate dir against fixtures
```

Typical loop after an engine change:

```bash
npx podium-pptx export --all --out out/candidate   # fresh export
node golden/compare.mjs out/candidate              # diff against committed goldens
# reviewed and intended? re-capture and commit:
npm run golden:capture
```

Comparison is tolerance-based, never byte-equal:

- **PNG** — per-slide pixel diff; a pixel counts as changed only above a
  per-channel threshold (default 12), a slide passes if <= 0.2% of pixels changed.
- **PPTX** — structural: slide count, element counts, shape geometry in EMUs
  within tolerance (default 2px @ 96dpi), text content exactly equal.

`compare.mjs --json` gives machine-readable results (useful for agents/CI).
