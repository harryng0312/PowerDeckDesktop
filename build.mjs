// Builds the app into dist/: the panel's own React code from ../PowerDeck/src,
// with Steam's libraries swapped for the stand-ins in ui/.
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import * as esbuild from "esbuild";

const here = path.dirname(fileURLToPath(import.meta.url));
const at = (...parts) => path.join(here, ...parts);

const SWAPS = [
  [/^@decky\/ui$/, at("ui/decky-ui.tsx")],
  [/^@decky\/api$/, at("ui/decky-api.ts")],
  [/^\.\.\/platform$/, at("ui/platform.ts")],
  [/^\.\/sections\/Updates$/, at("ui/DesktopUpdates.tsx")],
];

const standIns = {
  name: "stand-ins",
  setup(build) {
    for (const [filter, file] of SWAPS) build.onResolve({ filter }, () => ({ path: file }));
    // The panel's sources live in the plugin's folder; they must share this
    // app's React, or there would be two of it.
    build.onResolve({ filter: /^react(-dom|-icons)?(\/.*)?$/ }, (args) =>
      args.pluginData === "here"
        ? undefined
        : build.resolve(args.path, { resolveDir: here, kind: args.kind, pluginData: "here" }));
  },
};

rmSync(at("dist"), { recursive: true, force: true });
mkdirSync(at("dist"));

await esbuild.build({
  entryPoints: [at("ui/index.tsx")],
  outfile: at("dist/renderer.js"),
  bundle: true,
  minify: true,
  target: "chrome130",
  // The plugin's tsconfig expects Steam's React; here React is bundled.
  tsconfigRaw: { compilerOptions: { jsx: "react-jsx" } },
  define: { "process.env.NODE_ENV": '"production"' },
  plugins: [standIns],
  logLevel: "warning",
});

for (const file of ["main.js", "preload.js", "socket-client.js", "ui/index.html", "ui/style.css"]) {
  copyFileSync(at(file), at("dist", path.basename(file)));
}

const { version } = JSON.parse(readFileSync(at("package.json"), "utf8"));
writeFileSync(at("dist/package.json"), JSON.stringify(
  { name: "powerdeck-desktop", productName: "PowerDeck", version, main: "main.js" }, null, 2));
