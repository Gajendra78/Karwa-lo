import http from "node:http";
import { readFileSync, mkdirSync } from "node:fs";
import { extname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createClient } from "@libsql/client";
import { configure } from "./db.mjs";
import handler from "./handler.mjs";
import { servePage } from "./growth.mjs";
if (!process.env.TURSO_DATABASE_URL && !process.env.TURSO_AUTH_TOKEN) {
  const dir = process.env.DATA_DIR || "data";
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  configure(
    createClient({ url: pathToFileURL(resolve(dir, "karwalo.db")).href }),
  );
}
const files = new Map(
  [
    "index.html",
    "app.js",
    "icons.js",
    "tools.js",
    "styles.css",
    "logo.webp",
    "cheers.svg",
    "font.woff2",
    "icons-license.txt",
    "font-license.txt",
  ].map((n) => [
    "/" + n,
    readFileSync(new URL("./public/" + n, import.meta.url)),
  ]),
);
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".txt": "text/plain",
};
const server = http.createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; object-src 'none'",
  );
  const path = req.url.split("?")[0] || "/";
  if (path === "/health") {
    res.end("ok");
    return;
  }
  if (path === "/api" || path === "/api/karwa") return handler(req, res);
  if (servePage(path, res, files.get("/index.html"))) return;
  if (!files.has(path)) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.setHeader("Content-Type", mime[extname(path)]);
  res.end(files.get(path));
});
server.listen(
  Number(process.env.PORT || 3000),
  process.env.HOST || "127.0.0.1",
  () => console.log("Karwa Lo listening on port " + server.address().port),
);
