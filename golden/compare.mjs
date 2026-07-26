#!/usr/bin/env node
// Compare a candidate render/export set against the golden fixtures.
//
// This is the oracle that verifies engine changes stayed faithful to the
// committed render output: "matches the golden within tolerance", not
// "byte-identical".
//
//   PPTX  — structural: same slide count, same shape element counts, shape
//           geometry (position + size, in EMUs) within a tolerance, and text
//           content exactly equal. Never a byte compare (timestamps/rIds vary).
//   PNG   — per-slide pixel diff after decoding both images; a pixel counts as
//           different only if a channel differs by more than --px-threshold, and
//           the slide passes if the differing fraction is <= --px-max-frac.
//
// Usage:
//   node compare.mjs <candidateDir> [goldenDir]
//     --pos-tol <emu>      geometry tolerance per coordinate  (default 19050 = 2px @96dpi)
//     --px-threshold <n>   per-channel abs diff to count a pixel changed (default 12)
//     --px-max-frac <f>    max fraction of changed pixels to still pass (default 0.002)
//     --json               emit machine-readable JSON instead of the text report
//
// Both dirs are laid out like capture.mjs output: <dir>/<deck>/deck.pptx and
// <dir>/<deck>/slide-NN.png. Exit code 0 = all pass, 1 = any failure.

import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { extractPptx, EMU_PER_INCH } from "./lib/pptx-extract.mjs";
import { comparePng } from "./lib/png-diff.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));

function parseArgs(argv) {
  const o = {
    candidate: null,
    golden: join(__dirname, "fixtures"),
    posTol: 19050,     // 2 px at 96 dpi (1 px = 9525 EMU); absorbs text-measurement jitter
    pxThreshold: 12,   // per-channel; absorbs anti-aliasing
    pxMaxFrac: 0.002,  // 0.2% of pixels may differ and still pass
    json: false,
  };
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--pos-tol") o.posTol = Number(argv[++i]);
    else if (a === "--px-threshold") o.pxThreshold = Number(argv[++i]);
    else if (a === "--px-max-frac") o.pxMaxFrac = Number(argv[++i]);
    else if (a === "--json") o.json = true;
    else positional.push(a);
  }
  if (!positional.length) throw new Error("candidate dir required: node compare.mjs <candidateDir> [goldenDir]");
  o.candidate = resolve(positional[0]);
  if (positional[1]) o.golden = resolve(positional[1]);
  return o;
}

function deckDirs(root) {
  return readdirSync(root)
    .filter((n) => existsSync(join(root, n)) && statSync(join(root, n)).isDirectory())
    .sort();
}

async function comparePptx(goldPath, candPath, posTol) {
  if (!existsSync(candPath)) return { present: false, pass: false, issues: ["candidate deck.pptx missing"] };
  const gold = await extractPptx(readFileSync(goldPath));
  const cand = await extractPptx(readFileSync(candPath));
  const issues = [];
  let maxPosDelta = 0;
  let maxSizeDelta = 0;

  if (gold.slideCount !== cand.slideCount) {
    issues.push(`slide count ${cand.slideCount} != golden ${gold.slideCount}`);
  }
  const n = Math.min(gold.slideCount, cand.slideCount);
  for (let i = 0; i < n; i++) {
    const g = gold.slides[i], c = cand.slides[i];
    const tag = `slide ${i + 1}`;
    for (const k of ["sp", "pic", "graphicFrame"]) {
      if (g.counts[k] !== c.counts[k]) issues.push(`${tag}: ${k} count ${c.counts[k]} != golden ${g.counts[k]}`);
    }
    if (g.offs.length !== c.offs.length) {
      issues.push(`${tag}: ${c.offs.length} positions != golden ${g.offs.length}`);
    } else {
      for (let j = 0; j < g.offs.length; j++) {
        const dx = Math.abs(g.offs[j].x - c.offs[j].x);
        const dy = Math.abs(g.offs[j].y - c.offs[j].y);
        maxPosDelta = Math.max(maxPosDelta, dx, dy);
        if (dx > posTol || dy > posTol) {
          issues.push(`${tag}: shape ${j} position off by (${dx},${dy}) EMU > ${posTol}`);
        }
      }
    }
    if (g.exts.length !== c.exts.length) {
      issues.push(`${tag}: ${c.exts.length} sizes != golden ${g.exts.length}`);
    } else {
      for (let j = 0; j < g.exts.length; j++) {
        const dcx = Math.abs(g.exts[j].cx - c.exts[j].cx);
        const dcy = Math.abs(g.exts[j].cy - c.exts[j].cy);
        maxSizeDelta = Math.max(maxSizeDelta, dcx, dcy);
        if (dcx > posTol || dcy > posTol) {
          issues.push(`${tag}: shape ${j} size off by (${dcx},${dcy}) EMU > ${posTol}`);
        }
      }
    }
    if (g.text !== c.text) {
      issues.push(`${tag}: text differs`);
    }
  }
  return {
    present: true,
    pass: issues.length === 0,
    slideCount: cand.slideCount,
    maxPosDeltaEmu: maxPosDelta,
    maxSizeDeltaEmu: maxSizeDelta,
    maxPosDeltaPx: +(maxPosDelta / (EMU_PER_INCH / 96)).toFixed(2),
    issues,
  };
}

function comparePngs(goldDir, candDir, opts) {
  const goldPngs = readdirSync(goldDir).filter((f) => /^slide-\d+\.png$/.test(f)).sort();
  const results = [];
  for (const f of goldPngs) {
    const candPath = join(candDir, f);
    if (!existsSync(candPath)) {
      results.push({ file: f, pass: false, reason: "missing in candidate" });
      continue;
    }
    const r = comparePng(readFileSync(join(goldDir, f)), readFileSync(candPath), { channelThreshold: opts.pxThreshold });
    if (!r.ok) {
      results.push({ file: f, pass: false, reason: r.reason });
      continue;
    }
    results.push({
      file: f,
      pass: r.diffFraction <= opts.pxMaxFrac,
      diffFraction: r.diffFraction,
      diffPixels: r.diffPixels,
      maxChannelDelta: r.maxChannelDelta,
    });
  }
  return results;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!existsSync(opts.golden)) throw new Error(`golden dir not found: ${opts.golden}`);
  if (!existsSync(opts.candidate)) throw new Error(`candidate dir not found: ${opts.candidate}`);

  const decks = deckDirs(opts.golden);
  const report = { golden: opts.golden, candidate: opts.candidate, opts: {
    posTolEmu: opts.posTol, pxThreshold: opts.pxThreshold, pxMaxFrac: opts.pxMaxFrac,
  }, decks: [] };

  let allPass = true;

  for (const deck of decks) {
    const goldDir = join(opts.golden, deck);
    const candDir = join(opts.candidate, deck);
    const goldPptx = join(goldDir, "deck.pptx");

    const entry = { deck, pptx: null, png: { total: 0, passed: 0, failures: [] } };

    if (existsSync(goldPptx)) {
      entry.pptx = await comparePptx(goldPptx, join(candDir, "deck.pptx"), opts.posTol);
      if (!entry.pptx.pass) allPass = false;
    }
    if (!existsSync(candDir)) {
      entry.png = { total: 0, passed: 0, failures: [{ file: "*", reason: "candidate deck dir missing" }] };
      allPass = false;
    } else {
      const pngResults = comparePngs(goldDir, candDir, opts);
      entry.png.total = pngResults.length;
      entry.png.passed = pngResults.filter((r) => r.pass).length;
      entry.png.failures = pngResults.filter((r) => !r.pass).map((r) => ({
        file: r.file, reason: r.reason, diffFraction: r.diffFraction, maxChannelDelta: r.maxChannelDelta,
      }));
      entry.png.maxDiffFraction = pngResults.reduce((m, r) => Math.max(m, r.diffFraction || 0), 0);
      if (entry.png.passed !== entry.png.total) allPass = false;
    }
    report.decks.push(entry);
  }

  report.pass = allPass;

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    printReport(report);
  }
  process.exit(allPass ? 0 : 1);
}

function printReport(r) {
  console.log(`Golden:    ${r.golden}`);
  console.log(`Candidate: ${r.candidate}`);
  console.log(`Tolerances: pos ${r.opts.posTolEmu} EMU (${(r.opts.posTolEmu / (EMU_PER_INCH / 96)).toFixed(1)}px) · pixel channel>${r.opts.pxThreshold} · max diff frac ${r.opts.pxMaxFrac}`);
  console.log("");
  for (const d of r.decks) {
    const p = d.pptx;
    const pptxStr = !p ? "no golden pptx"
      : p.pass ? `pptx OK (${p.slideCount} slides, max pos Δ ${p.maxPosDeltaEmu} EMU / ${p.maxPosDeltaPx}px)`
      : `pptx FAIL (${p.issues.length} issue${p.issues.length === 1 ? "" : "s"})`;
    const pngStr = `png ${d.png.passed}/${d.png.total}` +
      (d.png.maxDiffFraction != null ? ` (max diff ${(d.png.maxDiffFraction * 100).toFixed(3)}%)` : "");
    const ok = (!p || p.pass) && d.png.passed === d.png.total && d.png.failures.length === 0;
    console.log(`${ok ? "PASS" : "FAIL"}  ${d.deck.padEnd(32)} ${pptxStr} · ${pngStr}`);
    if (p && !p.pass) for (const iss of p.issues.slice(0, 12)) console.log(`        pptx: ${iss}`);
    for (const f of d.png.failures.slice(0, 12)) {
      console.log(`        png ${f.file}: ${f.reason || `diff ${(f.diffFraction * 100).toFixed(3)}% (maxΔ ${f.maxChannelDelta})`}`);
    }
  }
  console.log("");
  console.log(r.pass ? "RESULT: PASS — candidate matches golden within tolerance." : "RESULT: FAIL — see issues above.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
