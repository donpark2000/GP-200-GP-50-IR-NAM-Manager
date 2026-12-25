// The local server: right files, no kept copies, nothing outside this folder.
import assert from "node:assert/strict";
import { request } from "node:http";
import test from "node:test";
import { server } from "../serve.js";

/** By hand, as fetch tidies ".." away before sending. */
const get = (path) => new Promise((resolve, reject) => {
  request({ host: "127.0.0.1", port: server.address().port, path }, (res) => {
    let body = "";
    res.on("data", (d) => { body += d; }).on("end", () => resolve({ status: res.statusCode, type: res.headers["content-type"], cache: res.headers["cache-control"], body }));
  }).on("error", reject).end();
});

test("serves the app, tells the browser to keep no copies, and refuses the rest", async () => {
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  try {
    const page = await get("/?fake");
    assert.deepEqual([page.status, page.type, page.cache], [200, "text/html; charset=utf-8", "no-store"]);
    assert.match(page.body, /<title>IR &amp; NAM Manager/);
    assert.equal((await get("/src/ui/app.js")).type, "text/javascript; charset=utf-8");
    assert.equal((await get("/src/ui/pedal-gp50.svg")).type, "image/svg+xml; charset=utf-8");
    for (const path of ["/nothing.js", "/src", "/.git/config", "/.claude/launch.json", "/%2e%2e/%2e%2e/x", "/..%5c..%5cx", "/%zz"]) {
      assert.equal((await get(path)).status, 404, path);
    }
  } finally {
    server.closeAllConnections();
    await new Promise((r) => server.close(r));
  }
});
