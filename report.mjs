import { remote } from "./db.mjs";
import { createClient } from "@libsql/client";
import { pathToFileURL } from "node:url";
const db = process.env.TURSO_DATABASE_URL
  ? remote()
  : createClient({
      url: pathToFileURL((process.env.DATA_DIR || "data") + "/karwalo.db").href,
    });
console.table(
  (
    await db.execute(
      "SELECT * FROM reach WHERE day>=date('now','-29 days') ORDER BY day DESC,channel,action",
    )
  ).rows,
);
db.close();
