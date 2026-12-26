// Serves the app on this PC only: npm run serve, then http://localhost:8010.
// Another port and folder: node serve.js 8011 <folder made by tools/make-site.js>.
// The browser is told to keep no copies: with old and new files mixed, the app
// doesn't start (journal, 2026-12-25).

import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(process.argv[3] ?? fileURLToPath(new URL(".", import.meta.url)));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png" };

export const server = createServer(async (req, res) => {
  const answer = (status, body, type = "text/plain") => {
    res.writeHead(status, { "Content-Type": `${type}; charset=utf-8`, "Cache-Control": "no-store" }).end(body);
  };
  try {
    const path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    const file = resolve(ROOT, `.${path.endsWith("/") ? `${path}index.html` : path}`);
    // Only this folder's files, and nothing hidden such as .git.
    if (!file.startsWith(ROOT + sep) || /[\\/]\./.test(file.slice(ROOT.length))) return answer(404, "Not found");
    answer(200, await readFile(file), TYPES[extname(file)] ?? "text/plain");
  } catch {
    answer(404, "Not found");
  }
});

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.argv[2] ?? 8010);
  server.on("error", (e) => {
    console.error(e.code === "EADDRINUSE" ? `Port ${port} is in use: the app may be running already. Try http://localhost:${port}` : e.message);
    process.exitCode = 1;
  });
  server.listen(port, "127.0.0.1", () => console.log(`The app is at http://localhost:${port}. Press Ctrl+C to stop.`));
}
