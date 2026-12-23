// Copies gp200-studio's NAM-to-SnapTone converter into src/vendor/gp200-studio,
// with the TypeScript types removed so the browser can run it as it is. Nothing
// else is changed. Never edit the copies by hand: run this again.
//
//   node tools/vendor-converter.js <folder with a gp200-studio checkout>

import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const FILES = [
  "nam/index", "nam/namFile", "nam/common", "nam/wavenet", "nam/a2",
  "snaptone/container", "snaptone/dsp", "snaptone/excitation", "snaptone/fit", "snaptone/hypothesis",
  "snaptone/model", "snaptone/pedalFixed", "snaptone/quality", "snaptone/resample", "snaptone/target",
];
const from = process.argv[2];
if (!from) {
  console.error("Usage: node tools/vendor-converter.js <gp200-studio checkout>");
  process.exit(2);
}
const to = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "vendor", "gp200-studio");
const commit = execFileSync("git", ["-C", from, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();

for (const f of FILES) {
  const ts = readFileSync(join(from, "src", "core", `${f}.ts`), "utf8").replaceAll("\r\n", "\n");
  const js = stripTypeScriptTypes(ts)
    .replace(/(from\s+['"]\.[^'"]*)\.ts(['"])/g, "$1.js$2")
    .replace(/[ \t]+$/gm, "");
  const out = join(to, `${f}.js`);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, `// From kabir0st/gp200-studio (GPL-3.0-only), commit ${commit.slice(0, 7)}, src/core/${f}.ts,\n// types removed by tools/vendor-converter.js. See ../NOTICE.md.\n${js}`);
}
console.log(`${FILES.length} files written from commit ${commit}`);
