import {
  mkdirSync,
  copyFileSync,
  readFileSync,
  writeFileSync,
  rmSync,
} from "node:fs";
import { servePage, pages } from "./growth.mjs";
rmSync("dist", { recursive: true, force: true });
mkdirSync("dist");
const index = readFileSync("public/index.html");
for (const file of [
  "app.js",
  "tools.js",
  "icons.js",
  "styles.css",
  "logo.webp",
  "cheers.svg",
  "font.woff2",
  "font-license.txt",
  "icons-license.txt",
])
  copyFileSync("public/" + file, "dist/" + file);
for (const path of [
  "/",
  ...Object.keys(pages),
  "/robots.txt",
  "/sitemap.xml",
]) {
  const out =
    path === "/" ? "index.html" : path.slice(1) + (pages[path] ? ".html" : "");
  if (
    !servePage(
      path,
      {
        setHeader() {},
        writeHead() {
          throw Error("Set PUBLIC_ORIGIN");
        },
        end(data) {
          writeFileSync("dist/" + out, data);
        },
      },
      index,
    )
  )
    throw Error(path);
}
console.log("Karwa Lo static pages built");
