// Every source file parses, and every file a page or module names exists.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sources = readdirSync(join(root, "src"), { recursive: true }).filter((f) => f.endsWith(".js")).map((f) => join(root, "src", f));

test("every source file parses, and its imports exist", () => {
  assert.ok(sources.length >= 8, `found ${sources.length}`);
  for (const file of sources) {
    execFileSync(process.execPath, ["--check", file], { stdio: "pipe" });
    for (const [, path] of readFileSync(file, "utf8").matchAll(/(?:from |import\()"(\.[^"]+)"/g)) {
      assert.ok(existsSync(join(dirname(file), path)), `${file} imports ${path}`);
    }
  }
});

test("check.html's files exist, and none is on another site", () => {
  const paths = [...readFileSync(join(root, "check.html"), "utf8").matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]).filter((p) => p !== "data:,");
  assert.equal(paths.length, 2);
  for (const p of paths) assert.ok(existsSync(join(root, p)), p);
});
