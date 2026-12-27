import { createClient } from "@libsql/client";
import { pathToFileURL } from "node:url";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { configure, schema } from "./db.mjs";
import { migrate } from "./migrate.mjs";
import handler from "./api/karwa.js";
import { promisify } from "node:util";
import { scrypt, createHash } from "node:crypto";
const dir = mkdtempSync(join(tmpdir(), "klv5-"));
const path = join(dir, "legacy.db");
const old = createClient({ url: pathToFileURL(path).href });
const target = createClient({ url: pathToFileURL(join(dir, "new.db")).href });
delete process.env.TURSO_DATABASE_URL;
delete process.env.TURSO_AUTH_TOKEN;
async function call(body, cookie = "") {
  const req = { method: "POST", headers: { "x-karwa": "1", cookie }, body };
  const res = {
    statusCode: 200,
    setHeader(k, v) {
      if (k === "Set-Cookie") this.cookie = [v].flat()[0].split(";")[0];
    },
    end(raw) {
      this.data = JSON.parse(raw);
    },
  };
  await handler(req, res);
  return res;
}
try {
  assert.equal((await call({ op: "list" })).statusCode, 503);
  await old.batch(schema, "write");
  const key = await promisify(scrypt)("test-password-1", "salt", 64, {
    N: 32768,
    r: 8,
    p: 3,
    maxmem: 67108864,
  });
  const body = {
    name: "Legacy",
    time: "19:00",
    date: "2027-01-01",
    note: "",
    place: "India",
    state: "Planning",
    people: [],
    expenses: [],
    tasks: [],
    records: [],
  };
  await old.execute({
    sql: "INSERT INTO users VALUES('host','salt',?)",
    args: [key],
  });
  await old.execute({
    sql: "INSERT INTO parties VALUES('party','host','oldlink',1,?)",
    args: [JSON.stringify(body)],
  });
  await old.execute("INSERT INTO sessions VALUES('old','host',5000000000000)");
  old.close();
  assert.equal((await migrate(path, target)).parties, 1);
  await assert.rejects(migrate(path, target), /empty target/);
  assert.equal((await target.execute("SELECT * FROM sessions")).rows.length, 0);
  configure(target);
  await target.execute({
    sql: "INSERT INTO sessions VALUES(?, 'host',5000000000000)",
    args: [createHash("sha256").update("legacy").digest("hex")],
  });
  const legacy = await call(
    { op: "list" },
    "kl_session=legacy; kl_host=" + "f".repeat(48),
  );
  assert.equal(legacy.data.list[0].link, "oldlink");
  assert.equal((await call({ op: "view", link: "oldlink" })).data.plan, null);
  const reply = (name) =>
    call({
      op: "reply",
      link: "oldlink",
      rev: 1,
      guest: { name, cap: 0, status: "Going" },
    });
  const writes = await Promise.all([reply("One"), reply("Two")]);
  assert.deepEqual(writes.map((x) => x.statusCode).sort(), [200, 409]);
  assert.equal((await call({ op: "view", link: "oldlink" })).data.count, 1);
  console.log(
    "Vercel handler, missing environment, V4 migration, active legacy cookie, reused links and concurrent writers passed",
  );
} finally {
  target.close();
  rmSync(dir, { recursive: true, force: true });
}
