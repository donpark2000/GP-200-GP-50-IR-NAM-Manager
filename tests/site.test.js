// Every source file parses, and every file a page or module names exists.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sources = readdirSync(join(root, "src"), { recursive: true }).filter((f) => f.endsWith(".js")).map((f) => join(root, "src", f))
  .concat(["sw.js", "serve.js", "tools/make-site.js", "tools/make-icons.js"].map((f) => join(root, f)));

test("every source file parses, and its imports exist", async () => {
  assert.ok(sources.length >= 8, `found ${sources.length}`);
  // A few at a time: starting node once per file is the slow part.
  const queue = [...sources];
  const check = async () => { for (let f; (f = queue.pop());) await promisify(execFile)(process.execPath, ["--check", f]); };
  await Promise.all(Array.from({ length: 6 }, check));
  for (const file of sources) {
    for (const [, path] of readFileSync(file, "utf8").matchAll(/(?:from |import\()["'](\.[^"']+)["']/g)) {
      assert.ok(existsSync(join(dirname(file), path)), `${file} imports ${path}`);
    }
  }
});

test("each page's files exist, and none is on another site", () => {
  for (const [page, count] of [["check.html", 2], ["index.html", 4]]) {
    const paths = [...readFileSync(join(root, page), "utf8").matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]).filter((p) => p !== "data:,");
    assert.equal(paths.length, count, page);
    for (const p of paths) assert.ok(existsSync(join(root, p)), p);
  }
});
