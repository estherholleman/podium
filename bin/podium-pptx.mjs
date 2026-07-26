#!/usr/bin/env node
// podium-pptx CLI — preview and export decks from the current repo.
//
//   podium-pptx dev [--decks <dir>] [--port <n>]     dev server with hot reload
//   podium-pptx list [--decks <dir>]                 list discovered decks
//   podium-pptx export --deck <key> --pptx out.pptx  export one deck to PPTX
//   podium-pptx export --deck <key> --png out/       render slide-NN.png per slide
//   podium-pptx export --all --out out/              every deck, fixture layout
//
// Decks are discovered from ./decks (or --decks <dir>): every subfolder with an
// index.js exporting `slides` (and optionally name/description/theme) is a deck.

import { createRequire } from "node:module";
import { resolve } from "node:path";

const require = createRequire(import.meta.url);
const VERSION = require("../package.json").version;

function usage(msg) {
  if (msg) console.error(`error: ${msg}\n`);
  console.error(
    `podium-pptx v${VERSION} — declarative slide decks: preview in the browser, export real PPTX

usage:
  podium-pptx dev  [--decks <dir>] [--port <n>]
  podium-pptx list [--decks <dir>] [--json]
  podium-pptx export (--deck <key> [--deck <key> ...] | --all)
                     [--pptx <file>] [--png <dir>] [--out <dir>]
                     [--decks <dir>] [--json] [--quiet]

options:
  --decks <dir>      decks directory (default: ./decks)
  --port <n>         dev-server port (dev only; default 5173)
  --deck <key>       deck folder name (repeatable)
  --all              every discovered deck
  --pptx <file>      write the PPTX here (single --deck only)
  --png <dir>        write slide-NN.png here (single --deck only)
  --out <dir>        fixture layout: <dir>/<deck>/deck.pptx + slide-NN.png + manifest.json
  --json             machine-readable result on stdout
  --quiet            suppress progress logging

The export commands need Playwright's Chromium (one-time: npx playwright install chromium).`
  );
  process.exit(msg ? 2 : 0);
}

function parseArgs(argv) {
  const o = {
    cmd: null,
    decksDir: null,
    port: null,
    decks: [],
    all: false,
    pptx: null,
    png: null,
    out: null,
    json: false,
    quiet: false,
  };
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--decks") o.decksDir = resolve(argv[++i]);
    else if (a === "--port") o.port = Number(argv[++i]);
    else if (a === "--deck") o.decks.push(argv[++i]);
    else if (a === "--all") o.all = true;
    else if (a === "--pptx") o.pptx = resolve(argv[++i]);
    else if (a === "--png") o.png = resolve(argv[++i]);
    else if (a === "--out") o.out = resolve(argv[++i]);
    else if (a === "--json") o.json = true;
    else if (a === "--quiet") o.quiet = true;
    else if (a === "--version" || a === "-v") {
      console.log(VERSION);
      process.exit(0);
    } else if (a === "--help" || a === "-h") usage();
    else if (a.startsWith("-")) usage(`unknown option: ${a}`);
    else positional.push(a);
  }
  o.cmd = positional[0] ?? null;
  if (positional.length > 1) usage(`unexpected argument: ${positional[1]}`);
  if (!o.cmd) usage("no command: use dev, list, or export");
  if (!["dev", "list", "export"].includes(o.cmd)) usage(`unknown command: ${o.cmd}`);
  if (o.cmd === "export") {
    if (!o.all && !o.decks.length) usage("nothing to export: pass --deck <key> or --all");
    if (o.all && o.decks.length) usage("--all and --deck are mutually exclusive");
    if ((o.pptx || o.png) && (o.all || o.decks.length !== 1))
      usage("--pptx/--png target one deck; use --out for multi-deck runs");
    if (!o.pptx && !o.png && !o.out) usage("no output requested: pass --pptx, --png, and/or --out");
  }
  return o;
}

async function cmdDev(o) {
  const { createServer } = await import("vite");
  const { podiumViteConfig } = await import("../src/node/vite.mjs");
  const server = await createServer(podiumViteConfig({ decksDir: o.decksDir, port: o.port ?? undefined }));
  await server.listen();
  server.printUrls();
  console.error("\n  pick a deck on the homepage, or open ?deck=<key> directly");
  console.error("  chrome-free single slide: ?deck=<key>&print=<n>\n");
}

async function cmdList(o) {
  const { openPodium } = await import("../src/node/core.mjs");
  const podium = await openPodium({ decksDir: o.decksDir, log: () => {} });
  try {
    const decks = await podium.listDecks();
    if (o.json) console.log(JSON.stringify(decks, null, 2));
    else
      for (const d of decks)
        console.log(`${d.key.padEnd(28)} ${String(d.slides).padStart(3)} slides  ${d.name}`);
  } finally {
    await podium.close();
  }
}

async function cmdExport(o) {
  const { openPodium } = await import("../src/node/core.mjs");
  const log = o.quiet ? () => {} : console.error;
  const podium = await openPodium({ decksDir: o.decksDir, log });

  const failures = [];
  const output = { baseUrl: podium.baseUrl, results: [] };
  try {
    // Single-deck --pptx/--png targets.
    if (o.pptx || o.png) {
      const key = o.decks[0];
      log(`[podium] exporting ${key} ...`);
      const res = await podium.exportDeck(key, { pptxPath: o.pptx, pngDir: o.png });
      output.results.push(res);
      if (o.pptx && res.pptxError) failures.push({ deck: key, stage: "pptx", error: res.pptxError });
      if (res.pptx) log(`  pptx -> ${res.pptx.path} (${res.pptx.bytes} bytes)`);
      if (res.png) {
        log(
          `  png  -> ${o.png} (${res.png.length} slides)` +
            (res.renderErrorSlides.length
              ? ` — blank/render-error slides: ${res.renderErrorSlides.join(", ")}`
              : "")
        );
      }
    }

    // Fixture-layout output (single deck, subset, or --all).
    if (o.out) {
      const { results, failures: f } = await podium.exportAll(o.out, {
        keys: o.all ? null : o.decks,
        log,
      });
      output.results.push(...results);
      failures.push(...f);
      log(
        `\n[podium] done: ${results.length} deck(s), ` +
          `${results.reduce((s, d) => s + d.slides, 0)} slides -> ${o.out}`
      );
    }

    if (failures.length) {
      log(`\n${failures.length} failure(s):`);
      for (const f of failures) log(`  - ${f.deck} [${f.stage}]: ${f.error}`);
    }
    if (o.json) console.log(JSON.stringify({ ...output, failures }, null, 2));
    process.exitCode = failures.length ? 1 : 0;
  } finally {
    await podium.close();
  }
}

const o = parseArgs(process.argv.slice(2));
const run = { dev: cmdDev, list: cmdList, export: cmdExport }[o.cmd];
run(o).catch((err) => {
  console.error(String(err?.message || err));
  process.exit(1);
});
