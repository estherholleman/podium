#!/usr/bin/env node
// podium-pptx CLI — preview and export decks from the current repo.
//
//   podium-pptx init [--decks <dir>]                 scaffold a starter deck
//   podium-pptx dev [--decks <dir>] [--port <n>]     dev server with hot reload
//   podium-pptx list [--decks <dir>]                 list discovered decks
//   podium-pptx export --deck <key> --pptx out.pptx  export one deck to PPTX
//   podium-pptx export --deck <key> --png out/       render slide-NN.png per slide
//   podium-pptx export --all --out out/              every deck, fixture layout
//
// Decks are discovered from ./decks (or --decks <dir>): every subfolder with an
// index.js exporting `slides` (and optionally name/description/theme) is a deck.

import { createRequire } from "node:module";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const VERSION = require("../package.json").version;

function usage(msg) {
  if (msg) console.error(`error: ${msg}\n`);
  console.error(
    `podium-pptx v${VERSION} · declarative slide decks: preview in the browser, export real PPTX

usage:
  podium-pptx init [--decks <dir>]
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

The export commands need Playwright's Chromium (one-time: npx playwright install chromium).
The full slide API is in docs/authoring-guide.md inside this package; paste it
into your AI agent's context to have it write decks for you.`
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
  if (!o.cmd) usage("no command: use init, dev, list, or export");
  if (!["init", "dev", "list", "export"].includes(o.cmd)) usage(`unknown command: ${o.cmd}`);
  if (o.cmd === "export") {
    if (!o.all && !o.decks.length) usage("nothing to export: pass --deck <key> or --all");
    if (o.all && o.decks.length) usage("--all and --deck are mutually exclusive");
    if ((o.pptx || o.png) && (o.all || o.decks.length !== 1))
      usage("--pptx/--png target one deck; use --out for multi-deck runs");
    if (!o.pptx && !o.png && !o.out) usage("no output requested: pass --pptx, --png, and/or --out");
  }
  return o;
}

const STARTER_DECK = `// Your first podium deck. One deck = one folder under decks/ with an index.js
// exporting \`slides\`. Preview it:   npx podium-pptx dev
// Export it:                        npx podium-pptx export --deck hello --pptx out/hello.pptx
//
// The full element API (9 element types, 7 layout presets, patterns, gotchas)
// lives in the authoring guide — readable for you, and written to be pasted
// into an AI agent's context: node_modules/podium-pptx/docs/authoring-guide.md
import { theme, resolveSlide } from "podium-pptx";

export const name = "Hello Podium";
export const description = "Starter deck: edit decks/hello/index.js and watch it hot-reload";

const title = {
  id: "title",
  layout: "title",
  layoutProps: {
    title: "Hello Podium",
    subtitle: "This slide is a JavaScript object.\\nEdit decks/hello/index.js and save; the preview reloads.",
  },
};

const next = {
  id: "next-steps",
  layout: "content",
  layoutProps: {
    title: "Next steps",
    subtitle: "Slides are data: write them yourself, or have an AI agent write them.",
    bodyElements: [
      {
        type: "list",
        x: 0.75, y: 0.3, w: 8.5,
        items: [
          "Add a slide: append an object to the slides array below",
          "Try a raw-elements slide: swap layout/layoutProps for an elements: [] array",
          "Read the API: node_modules/podium-pptx/docs/authoring-guide.md",
          "Export real PowerPoint: npx podium-pptx export --deck hello --pptx out/hello.pptx",
        ],
        fontSize: 12.5, color: theme.colors.warmGray, lineHeight: 1.5,
      },
    ],
  },
};

export const slides = [title, next].map((s) => resolveSlide(s, theme));
`;

async function cmdInit(o) {
  const decksDir = o.decksDir ?? resolve(process.cwd(), "decks");
  const deckDir = join(decksDir, "hello");
  const entry = join(deckDir, "index.js");
  if (existsSync(entry)) usage(`${relative(process.cwd(), entry)} already exists; edit it, or copy the folder to start a second deck`);
  mkdirSync(deckDir, { recursive: true });
  writeFileSync(entry, STARTER_DECK);

  // Point at the authoring guide wherever this copy of the package lives —
  // node_modules for consumers, the repo itself when run from a clone.
  const pkgRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const guide = relative(process.cwd(), join(pkgRoot, "docs", "authoring-guide.md"));

  console.log(`created ${relative(process.cwd(), entry)}

next steps:
  npx podium-pptx dev          # live preview with hot reload
  npx podium-pptx export --deck hello --pptx out/hello.pptx

the slide API (paste it into your AI agent's context):
  ${guide}

working with a coding agent? give it that guide (or just the path) and describe
the deck you want; slides are plain data structures.`);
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
              ? `; blank/render-error slides: ${res.renderErrorSlides.join(", ")}`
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
const run = { init: cmdInit, dev: cmdDev, list: cmdList, export: cmdExport }[o.cmd];
run(o).catch((err) => {
  console.error(String(err?.message || err));
  process.exit(1);
});
