// Run only by the trusted database operator, in a private terminal.
import { remote, schema } from "./db.mjs";
import { createClient } from "@libsql/client";
import { randomBytes } from "node:crypto";
import { pathToFileURL } from "node:url";
import { join } from "node:path";
const db = process.env.TURSO_DATABASE_URL
  ? remote()
  : createClient({
      url: pathToFileURL(join(process.env.DATA_DIR || "data", "karwalo.db"))
        .href,
    });
try {
  await db.batch(schema, "write");
  const id = process.argv[2];
  if (!id) {
    const { rows } = await db.execute("SELECT id, body FROM parties");
    console.table(
      rows.map(({ id, body }) => {
        const x = JSON.parse(body);
        return { id, name: x.name, date: x.date };
      }),
    );
  } else {
    const origin = new URL(process.env.PUBLIC_ORIGIN || "http://localhost:3000")
      .origin;
    const row = (
      await db.execute({
        sql: "SELECT body,rev FROM parties WHERE id=?",
        args: [id],
      })
    ).rows[0];
    if (!row) throw Error("Party ID not found");
    const party = JSON.parse(row.body);
    if (!party.management) {
      party.management = randomBytes(24).toString("hex");
      const r = await db.execute({
        sql: "UPDATE parties SET body=?,rev=rev+1 WHERE id=? AND rev=?",
        args: [JSON.stringify(party), id, row.rev],
      });
      if (!r.rowsAffected) throw Error("Party changed. Try again.");
    }
    console.log("Private organiser access. Never post this URL in the group.");
    console.log(origin + "/#manage=" + id + "." + party.management);
  }
} finally {
  db.close();
}
