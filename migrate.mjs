import { DatabaseSync } from "node:sqlite";
import { remote, schema } from "./db.mjs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const tables = ["users", "parties", "bottle_votes", "bottle_quotes", "reach"];
export async function migrate(file, target) {
  const source = new DatabaseSync(file, { readOnly: true });
  try {
    const statements = [],
      counts = {};
    for (const t of tables) {
      const data = source
        .prepare("SELECT * FROM " + t + " ORDER BY rowid")
        .all();
      counts[t] = data.length;
      for (const row of data) {
        const args = Object.values(row);
        statements.push({
          sql:
            "INSERT INTO " +
            t +
            " VALUES(" +
            args.map(() => "?").join(",") +
            ")",
          args,
        });
      }
    }
    if (!counts.users) throw Error("No V4 accounts to import.");
    await target.batch(schema, "write");
    const occupied = await target.execute(
      "SELECT 1 WHERE " +
        tables.map((t) => "EXISTS(SELECT 1 FROM " + t + ")").join(" OR "),
    );
    if (occupied.rows.length)
      throw Error("Import requires an empty target. Nothing was overwritten.");
    // Guard the empty-target check inside the write batch as well.
    const occupiedSql = tables
      .map((t) => "EXISTS(SELECT 1 FROM " + t + ")")
      .join(" OR ");
    await target.batch(
      [
        "CREATE TABLE kl_empty_guard (n INTEGER CHECK(n=0))",
        "INSERT INTO kl_empty_guard SELECT CASE WHEN " +
          occupiedSql +
          " THEN 1 ELSE 0 END",
        ...statements,
        "DROP TABLE kl_empty_guard",
      ],
      "write",
    );
    for (const t of tables) {
      const result = await target.execute("SELECT COUNT(*) AS n FROM " + t);
      if (result.rows[0].n !== counts[t])
        throw Error("Check import counts before going live.");
    }
    return counts;
  } finally {
    source.close();
  }
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  if (!process.argv[2])
    throw Error(
      "Supply a backup path, for example npm run migrate -- ./data/karwalo.db",
    );
  const target = remote();
  try {
    console.table(await migrate(process.argv[2], target));
    console.log("Verified. Sign in again on V5.");
  } finally {
    target.close();
  }
}
