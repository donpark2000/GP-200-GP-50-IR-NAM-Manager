// Puts together the site as it's published, or to try it on this PC. The code
// goes in a folder of its own, v/<stamp>/, so files of two versions can never be
// mixed (journal, 2026-12-25), and sw.js gets its list: every file of this version,
// the converter included. After the GP-200 & GP-50 Patch Manager's stamp-site.js.
//
//   node tools/make-site.js <new folder> [stamp]     stamp: the commit, if left out
//   node serve.js 8011 <new folder>                  to try it

import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const AT_ROOT = ["index.html", "manifest.webmanifest", "sw.js", "icons", "LICENSE"];
const NOT_PUBLISHED = ["src/ui/check.js", "src/ui/check.css"]; // the old name check's

const filesIn = (dir) => readdirSync(dir, { recursive: true, withFileTypes: true }).filter((d) => d.isFile())
  .map((d) => relative(dir, join(d.parentPath, d.name)).split(sep).join("/")).sort();

/** Changes a file's text; `from` must be there exactly once, or the site isn't what this tool thinks. */
function edit(path, from, to) {
  const text = readFileSync(path, "utf8");
  if (text.split(from).length !== 2) throw new Error(`${path}: expected once: ${from}`);
  writeFileSync(path, text.replace(from, () => to));
}

/** @returns {{ stored: string[] }} the files of the offline copy. Throws if anything the page needs is missing. */
export function makeSite(out, stamp, date, root = ROOT) {
  if (!/^[\w-]+$/.test(stamp)) throw new Error(`Not usable as a folder name: ${stamp}`);
  if (existsSync(out) && readdirSync(out).length) throw new Error(`${out} isn't empty.`);
  const folder = `v/${stamp}`;
  mkdirSync(join(out, folder), { recursive: true });
  for (const f of AT_ROOT) cpSync(join(root, f), join(out, f), { recursive: true });
  cpSync(join(root, "src"), join(out, folder, "src"), {
    recursive: true, filter: (from) => !NOT_PUBLISHED.includes(relative(root, from).split(sep).join("/")),
  });
  edit(join(out, folder, "src/version.js"), 'BUILD = "local"', `BUILD = "${stamp}, ${date}"`);

  const page = readFileSync(join(out, "index.html"), "utf8").replaceAll('="src/', `="${folder}/src/`);
  writeFileSync(join(out, "index.html"), page);
  const named = [...page.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
  const icons = JSON.parse(readFileSync(join(out, "manifest.webmanifest"), "utf8")).icons.map((i) => i.src);
  if (!named.some((f) => f.startsWith(folder))) throw new Error("The page names no code.");
  for (const f of [...named, ...icons]) if (!existsSync(join(out, f))) throw new Error(`Missing: ${f}`);

  const stored = filesIn(out).filter((f) => !["sw.js", "LICENSE"].includes(f));
  edit(join(out, "sw.js"), 'CACHE = "ir-nam-manager-unstamped"', `CACHE = "ir-nam-manager-${stamp}"`);
  edit(join(out, "sw.js"), "FILES = []", `FILES = ${JSON.stringify(stored)}`);
  return { stored };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [out, stamp = execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim()] = process.argv.slice(2);
  if (!out) {
    console.error("Usage: node tools/make-site.js <new folder> [stamp]");
    process.exitCode = 2;
  } else {
    const { stored } = makeSite(resolve(out), stamp, new Date().toISOString().slice(0, 10));
    console.log(`Made ${resolve(out)}, version ${stamp}: ${stored.length} files in the offline copy.`);
  }
}
