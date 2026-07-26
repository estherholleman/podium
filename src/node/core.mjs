// Headless render+export core — Node driver.
//
// Programmatic API: turn a deck key into deck.pptx and slide-NN.png without the
// interactive UI and without manual steps.
//
//   import { openPodium } from "podium-pptx/node";
//   const podium = await openPodium();               // vite server + Chromium
//   const decks  = await podium.listDecks();
//   const buf    = await podium.exportPptx("demo");  // Buffer (throws on error)
//   await podium.renderPngs("demo", "out/png");      // slide-NN.png per slide
//   await podium.exportDeck("demo", { pptxPath, pngDir });  // never throws per-deck
//   await podium.exportAll("out/candidate");         // golden-fixture layout
//   await podium.close();
//
// Architecture: geometry is browser-measurement-driven, so the core keeps a real
// Chromium layout engine as an internal component — "headless" means no UI and
// no manual steps, not "no browser". The driver starts an ephemeral Vite dev
// server (the same app shell `podium-pptx dev` serves), drives headless
// Chromium through Playwright at a pinned 1280x720 viewport, and talks to the
// dedicated /headless.html entry (window.__podiumHeadless).

import { mkdirSync, writeFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { createServer } from "vite";
import { podiumViteConfig } from "./vite.mjs";
import { launchBrowser } from "./browser.mjs";

export const VIEWPORT = { w: 1280, h: 720 }; // 16:9 — exactly the slide canvas, no letterbox
const SETTLE_MS = 200; // post-networkidle settle before screenshots

// Keep the JS error line, not Playwright's evaluate wrapper noise.
function cleanBrowserError(err) {
  const clean = String(err?.message || err).replace(/\[[0-9;]*m/g, "");
  const line =
    clean.split("\n").find((l) => /Error|TypeError|not a function/.test(l)) ||
    clean.split("\n")[0];
  return line.replace(/^.*?(TypeError:|RangeError:|Error:)/, "$1").trim();
}

/**
 * Boot the headless harness. Options:
 *   decksDir  decks directory (default: <cwd>/decks — same as the CLI)
 *   log       progress logger (default console.error; pass () => {} to silence)
 */
export async function openPodium({ decksDir, log = console.error } = {}) {
  // Vite picks the next free port when the default is busy (strictPort is off),
  // so this coexists with a running `podium-pptx dev`.
  const server = await createServer({
    ...podiumViteConfig({ decksDir }),
    logLevel: "silent",
  });
  await server.listen();
  const base = server.resolvedUrls?.local?.[0]?.replace(/\/$/, "");
  if (!base) {
    await server.close();
    throw new Error("Vite dev server started but reported no local URL");
  }
  log(`[podium] serving app shell at ${base}`);

  let pageCtl;
  try {
    pageCtl = await launchBrowser({ width: VIEWPORT.w, height: VIEWPORT.h });
  } catch (err) {
    await server.close();
    throw err;
  }
  const { page, userAgent } = pageCtl;

  const harnessUrl = `${base}/headless.html`;
  const openHarnessPage = async () => {
    await page.goto(harnessUrl, { waitUntil: "networkidle" });
    await page.waitForFunction(
      "typeof window.__podiumHeadless === 'object' && window.__podiumHeadless !== null"
    );
  };

  // Boot: load the harness page once, read the registry.
  let decks;
  try {
    await openHarnessPage();
    decks = await page.evaluate("window.__podiumHeadless.decks");
    if (!Array.isArray(decks) || !decks.length) {
      throw new Error(
        `Harness page loaded but no decks found at ${harnessUrl}. ` +
          `Is there a decks/ directory with <deck>/index.js exporting slides?`
      );
    }
  } catch (err) {
    await pageCtl.close();
    await server.close();
    throw err;
  }

  const deckByKey = (key) => {
    const d = decks.find((x) => x.key === key);
    if (!d) {
      throw new Error(`Unknown deck "${key}". Known: ${decks.map((x) => x.key).join(", ")}`);
    }
    return d;
  };

  const harness = {
    baseUrl: base,
    userAgent,
    viewport: VIEWPORT,

    /** Deck metadata from the registry: [{ key, name, description, slides }] */
    async listDecks() {
      return decks;
    },

    /** Export one deck to PPTX. Returns a Buffer; throws if the export throws. */
    async exportPptx(key) {
      deckByKey(key);
      await openHarnessPage(); // fresh page per export: no leftover DOM from prior decks
      let b64;
      try {
        b64 = await page.evaluate(
          (k) => window.__podiumHeadless.exportBase64(k),
          key
        );
      } catch (err) {
        throw new Error(`PPTX export failed for "${key}": ${cleanBrowserError(err)}`);
      }
      if (typeof b64 !== "string" || !b64.length) {
        throw new Error(`PPTX export for "${key}" returned an empty payload`);
      }
      return Buffer.from(b64, "base64");
    },

    /**
     * Render every slide of a deck as slide-NN.png (1-based) into outDir.
     * Wait conditions: networkidle -> fonts loaded -> 200ms settle. A slide
     * whose render throws unmounts the React root and screenshots blank; it is
     * reported in renderErrorSlides (not thrown).
     * Returns { slides, files: [{ slide, file, bytes, renderOk }], renderErrorSlides }.
     */
    async renderPngs(key, outDir, { onSlide } = {}) {
      const deck = deckByKey(key);
      mkdirSync(outDir, { recursive: true });
      const files = [];
      const renderErrorSlides = [];
      for (let n = 1; n <= deck.slides; n++) {
        const file = join(outDir, `slide-${String(n).padStart(2, "0")}.png`);
        await page.goto(
          `${base}/headless.html?deck=${encodeURIComponent(key)}&print=${n}`,
          { waitUntil: "networkidle" }
        );
        await page.waitForFunction("document.fonts && document.fonts.status === 'loaded'");
        await page.waitForTimeout(SETTLE_MS);
        const rootChildren = await page.evaluate(
          "document.getElementById('root').childElementCount"
        );
        const renderOk = Number(rootChildren) > 0;
        if (!renderOk) renderErrorSlides.push(n);
        await page.screenshot({ path: file });
        const bytes = statSync(file).size;
        files.push({ slide: n, file, bytes, renderOk });
        onSlide?.({ slide: n, of: deck.slides, file, renderOk });
      }
      return { slides: deck.slides, files, renderErrorSlides };
    },

    /**
     * Export one deck to any combination of { pptxPath, pngDir }. Per-deck
     * failures are captured, not thrown, so multi-deck runs keep going.
     * Returns a result record.
     */
    async exportDeck(key, { pptxPath = null, pngDir = null, onSlide } = {}) {
      const deck = deckByKey(key);
      const result = {
        key,
        name: deck.name,
        slides: deck.slides,
        pptx: null,
        pptxError: null,
        png: null,
        renderErrorSlides: [],
      };
      if (pptxPath) {
        try {
          const buf = await harness.exportPptx(key);
          mkdirSync(dirname(resolve(pptxPath)), { recursive: true });
          writeFileSync(pptxPath, buf);
          result.pptx = { path: resolve(pptxPath), bytes: buf.length };
        } catch (err) {
          result.pptxError = cleanBrowserError(err);
        }
      }
      if (pngDir) {
        const r = await harness.renderPngs(key, pngDir, { onSlide });
        result.png = r.files.map((f) => ({
          file: f.file,
          bytes: f.bytes,
          renderOk: f.renderOk,
        }));
        result.renderErrorSlides = r.renderErrorSlides;
      }
      return result;
    },

    /**
     * Export decks (default: all) in the golden-fixture layout:
     *   <outDir>/<deck>/deck.pptx + slide-NN.png + manifest.json, plus a
     *   top-level manifest.json — directly consumable by golden/compare.mjs.
     * Returns { results, failures }.
     */
    async exportAll(outDir, { keys = null, log: logFn = log } = {}) {
      const wanted = keys?.length ? keys.map((k) => deckByKey(k)) : decks;
      mkdirSync(outDir, { recursive: true });
      const results = [];
      const failures = [];
      for (const deck of wanted) {
        const deckDir = join(outDir, deck.key);
        logFn(`[podium] ${deck.key} — ${deck.slides} slides`);
        const res = await harness.exportDeck(deck.key, {
          pptxPath: join(deckDir, "deck.pptx"),
          pngDir: deckDir,
        });
        if (res.pptxError) {
          logFn(`  ! PPTX export FAILED: ${res.pptxError}`);
          failures.push({ deck: deck.key, stage: "pptx", error: res.pptxError });
        } else if (res.pptx) {
          logFn(`  pptx: ${res.pptx.bytes} bytes`);
        }
        logFn(
          `  png: ${res.png.length}/${deck.slides} slides` +
            (res.renderErrorSlides.length
              ? ` (${res.renderErrorSlides.length} blank/render-error: slides ${res.renderErrorSlides.join(", ")})`
              : "")
        );
        const deckManifest = {
          key: deck.key,
          name: deck.name,
          slides: deck.slides,
          pptx: res.pptx ? { file: "deck.pptx", bytes: res.pptx.bytes } : null,
          pptxError: res.pptxError,
          renderErrorSlides: res.renderErrorSlides,
          screenshots: res.png.map((p, i) => ({
            file: `slide-${String(i + 1).padStart(2, "0")}.png`,
            bytes: p.bytes,
            renderOk: p.renderOk,
          })),
        };
        writeFileSync(join(deckDir, "manifest.json"), JSON.stringify(deckManifest, null, 2) + "\n");
        results.push(deckManifest);
      }
      const topManifest = {
        generatedAt: new Date().toISOString(),
        generator: "podium-pptx headless core (src/node/core.mjs)",
        baseUrl: base,
        viewport: VIEWPORT,
        userAgent,
        node: process.version,
        deckCount: results.length,
        totalSlides: results.reduce((s, d) => s + d.slides, 0),
        decks: results.map((d) => ({
          key: d.key,
          name: d.name,
          slides: d.slides,
          pptx: !!d.pptx,
          renderErrorSlides: d.renderErrorSlides,
        })),
        knownIssues: results
          .filter((d) => !d.pptx || d.renderErrorSlides.length)
          .map((d) => ({
            deck: d.key,
            pptxExport: d.pptx ? "ok" : `FAILED: ${d.pptxError}`,
            renderErrorSlides: d.renderErrorSlides,
          })),
      };
      writeFileSync(join(outDir, "manifest.json"), JSON.stringify(topManifest, null, 2) + "\n");
      return { results, failures };
    },

    /** Close the browser and the vite server. */
    async close() {
      await pageCtl.close();
      await server.close();
    },
  };

  return harness;
}
