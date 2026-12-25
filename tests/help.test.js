// The help names buttons and pages; each must be on a screen under that very name.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { HELP, INFO, pieces } from "../src/ui/help.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const app = read("../src/ui/app.js").replaceAll("${model}", "GP-50") + read("../index.html");
const texts = [...HELP.map(([, c]) => c), ...Object.values(INFO).map(([, c]) => c)].flat(2).filter((t) => typeof t === "string");
const labels = [...new Set(texts.flatMap(pieces).filter((p) => p.kind === "label").map((p) => p.text.replace("GP-200", "GP-50")))];
/** As the start of a text in quotes or a tag: a word in a comment or in the middle of a sentence doesn't count. */
const onScreen = (label) => ['"', "`", ">"].some((q) => app.includes(q + label));

test("every button and page the help names exists", () => {
  assert.ok(labels.length >= 15, `found ${labels.length}`);
  assert.deepEqual(labels.filter((l) => !onScreen(l)), []);
  assert.ok(!onScreen("Read again")); // a name the app no longer uses
});

test("the marks in the help texts are all closed, and every i button has a text", () => {
  for (const t of texts) assert.ok(!/\*\*|__/.test(pieces(t).map((p) => p.text).join("")), t);
  const used = [...app.matchAll(/info\("(\w+)"\)/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(used)].sort(), Object.keys(INFO).sort());
});
