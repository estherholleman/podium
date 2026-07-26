// Shared Vite configuration for podium-pptx.
//
// The package ships the app shell (index.html / headless.html / src/); the
// decks live in the CONSUMER's repo, discovered at serve time from a decks
// directory (default: ./decks under cwd). The registry the app imports —
// `virtual:podium-decks` — is generated here by scanning that directory.
//
// Deck convention: decks/<key>/index.js exporting
//   slides       (required) array of slide objects
//   name         (optional) display name, defaults to the folder name
//   description  (optional) one-liner for the deck picker
//   theme        (optional) full theme object overriding the package default

import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
import { existsSync, readdirSync } from "node:fs";
import react from "@vitejs/plugin-react";

const __dirname = dirname(fileURLToPath(import.meta.url));
export const PACKAGE_ROOT = resolve(__dirname, "..", "..");

const VIRTUAL_ID = "virtual:podium-decks";
const RESOLVED_ID = "\0" + VIRTUAL_ID;

/** Scan a decks directory: every subfolder with an index.js is a deck. */
export function discoverDecks(decksDir) {
  if (!existsSync(decksDir)) return [];
  return readdirSync(decksDir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && existsSync(join(decksDir, e.name, "index.js")))
    .map((e) => ({ key: e.name, entry: join(decksDir, e.name, "index.js") }))
    .sort((a, b) => a.key.localeCompare(b.key));
}

function decksVirtualModule(decksDir) {
  return {
    name: "podium-decks",
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_ID;
    },
    load(id) {
      if (id !== RESOLVED_ID) return;
      const found = discoverDecks(decksDir);
      const imports = found.map(
        (d, i) => `import * as deck${i} from ${JSON.stringify(d.entry)};`
      );
      const entries = found.map(
        (d, i) =>
          `  ${JSON.stringify(d.key)}: { name: deck${i}.name ?? ${JSON.stringify(
            d.key
          )}, description: deck${i}.description ?? "", slides: deck${i}.slides, theme: deck${i}.theme },`
      );
      return [
        `// generated from ${decksDir}`,
        ...imports,
        "export const decks = {",
        ...entries,
        "};",
        "",
      ].join("\n");
    },
    configureServer(server) {
      // Edits to existing deck files hot-reload on their own; the registry only
      // goes stale when a deck folder appears or disappears — watch for that.
      server.watcher.add(decksDir);
      const invalidate = (file) => {
        if (!file.startsWith(decksDir)) return;
        const mod = server.moduleGraph.getModuleById(RESOLVED_ID);
        if (mod) {
          server.moduleGraph.invalidateModule(mod);
          server.ws.send({ type: "full-reload" });
        }
      };
      server.watcher.on("add", invalidate);
      server.watcher.on("unlink", invalidate);
      server.watcher.on("addDir", invalidate);
      server.watcher.on("unlinkDir", invalidate);
    },
  };
}

/**
 * Build the Vite config. Options:
 *   decksDir  directory containing deck folders (default: <cwd>/decks)
 *   port      dev-server port (default: 5173; the export harness passes 0
 *             for an ephemeral port)
 */
export function podiumViteConfig({ decksDir, port } = {}) {
  const absDecks = resolve(decksDir ?? join(process.cwd(), "decks"));
  return {
    root: PACKAGE_ROOT,
    configFile: false,
    plugins: [react(), decksVirtualModule(absDecks)],
    resolve: {
      // Deck files import "podium-pptx"; point that at THIS package's source so
      // the serving engine and the deck-facing API are always the same version.
      alias: { "podium-pptx": join(PACKAGE_ROOT, "src", "index.js") },
      dedupe: ["react", "react-dom"],
    },
    server: {
      port: port ?? 5173,
      // The decks dir and the consumer repo (its node_modules serves react &co
      // when the package is installed as a dependency) live outside the package
      // root — allow serving both.
      fs: { allow: [PACKAGE_ROOT, absDecks, process.cwd()] },
    },
  };
}
