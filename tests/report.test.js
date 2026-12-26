import assert from "node:assert/strict";
import test from "node:test";
import { browserSummary, issueUrl } from "../src/core/report.js";

const bodyOf = (url) => new URL(url).searchParams.get("body");

test("new issue: filled in with what the app knows, and never too long for GitHub", () => {
  const info = { version: "v9", browser: "Edge 160 on Windows", pedals: ["GP-50, firmware 1.1.0"], lastError: "Error: no & go #1\n  at somewhere.js", logFile: "my.log" };
  const url = issueUrl(info);
  assert.match(url, /^https:\/\/github\.com\/donpark2000\/GP-200-GP-50-IR-NAM-Manager\/issues\/new\?/);
  for (const s of ["Version: v9", "Edge 160 on Windows", "GP-50, firmware 1.1.0", "Last error: Error: no & go #1\n", "the file the app just saved (my.log)"]) assert.ok(bodyOf(url).includes(s), s);
  assert.ok(!bodyOf(url).includes("somewhere.js"));
  assert.match(bodyOf(issueUrl({ ...info, pedals: [], lastError: null })), /for example: GP-200[^]*Last error: none/);
  assert.ok(issueUrl({ ...info, lastError: "“é”".repeat(5000) }).length <= 6000);
});

test("the browser's real name is used, not its decoy", () => {
  const brands = [{ brand: "Not?A_Brand", version: "8" }, { brand: "Chromium", version: "160" }, { brand: "Microsoft Edge", version: "160" }];
  assert.equal(browserSummary({ brands, platform: "Windows" }, "ua"), "Microsoft Edge 160 on Windows");
  assert.equal(browserSummary(undefined, "Firefox/140"), "Firefox/140");
});
