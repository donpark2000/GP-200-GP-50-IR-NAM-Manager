// The README's example for other projects: its imports exist, and it works as written, on a fake pedal.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fakeMidiAccess } from "../src/dev/fake-pedals.js";
import { wavFile } from "./helpers.js";

test("the README's example loads an IR", { timeout: 20000 }, async () => {
  const [, code] = /```js\r?\n([^]*?)```/.exec(readFileSync(new URL("../README.md", import.meta.url), "utf8"));
  const imports = [...code.matchAll(/^import \{ (.+) \} from "\.(.+)";/gm)];
  assert.ok(imports.length >= 4);
  const given = { wavBytes: wavFile(), navigator: { requestMIDIAccess: async () => fakeMidiAccess() } };
  for (const [, names, path] of imports) {
    const module = await import(`..${path}`);
    for (const n of names.split(", ")) assert.ok(given[n] = module[n], `${path} has ${n}`);
  }
  const body = code.replace(/^import .*$/gm, "");
  const run = Object.getPrototypeOf(async () => {}).constructor(...Object.keys(given), `${body}; return result;`);
  const result = await run(...Object.values(given));
  assert.equal(result.problem, null);
  assert.equal(result.after.places.find((p) => p.kind === "ir" && p.number === 3).name, "My cab");
});
