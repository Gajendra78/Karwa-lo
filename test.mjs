import { tamil, dated } from "./catalogue.mjs";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
const dir = mkdtempSync(join(tmpdir(), "kl-"));
let server, base;
async function start() {
  server = spawn(process.execPath, ["local.mjs"], {
    env: {
      ...process.env,
      HOST: "127.0.0.1",
      PORT: "0",
      PUBLIC_ORIGIN: "https://example.org",
      DATA_DIR: dir,
      TURSO_DATABASE_URL: "",
      TURSO_AUTH_TOKEN: "",
      VERCEL: "",
      SIGNUP_CODE: "",
      NODE_ENV: "test",
    },
    stdio: ["ignore", "pipe", "inherit"],
  });
  const [line] = await Promise.race([
    once(server.stdout, "data"),
    once(server, "exit").then(() => {
      throw Error("startup failed");
    }),
  ]);
  base = "http://127.0.0.1:" + line.toString().trim().split(" ").pop();
}
async function stop() {
  if (server && server.exitCode == null && !server.killed) {
    server.kill();
    await once(server, "exit");
  }
}
function client() {
  let cookie = "";
  return async (op, data = {}, expected = 200) => {
    const r = await fetch(base + "/api/karwa", {
      method: "POST",
      headers: { "X-Karwa": "1", cookie, "Content-Type": "application/json" },
      body: JSON.stringify({ op, ...data }),
    });
    if (r.headers.has("set-cookie"))
      cookie = r.headers.get("set-cookie").split(";")[0];
    const o = await r.json();
    assert.equal(r.status, expected, op + ": " + JSON.stringify(o));
    return o;
  };
}
try {
  await start();
  const a = client(),
    b = client(),
    g = client(),
    h = client();
  const credentials = { user: "host", pass: "test-password-1" };
  await a("signup", credentials);
  await b("signup", { ...credentials, user: "host2" });
  await g("list", {}, 401);
  const select = { adult: true, state: "Odisha", type: "Whisky" };
  await g("drinks", select, 401);
  await a("drinks", { ...select, adult: false }, 403);
  const items = (await a("drinks", select)).items;
  assert(
    items.length >= 3 && items.every((x) => x.type === "Whisky" && !x.rating),
  );
  const rate = { ...select, id: items[0].id, score: 5 };
  await a("rate", rate);
  await a("rate", { ...rate, score: 3 });
  await b("rate", rate);
  const first = (await a("drinks", select)).items[0];
  assert.equal(first.votes, 2);
  assert.equal(first.rating, 4);
  assert.equal(first.mine, 3);
  await b("rate", { ...rate, score: 6 }, 400);
  const place = { ...select, state: "Chandigarh" };
  const quote = (
    await a("quote", { ...place, name: "Test item", price: 950, ml: 750 })
  ).items[0];
  assert(quote.own);
  assert.equal((await b("drinks", place)).items.length, 0);
  assert.equal(
    (await a("dropQuote", { ...place, id: quote.id })).items.length,
    0,
  );
  assert.equal(dated.length, 33);
  const response = await tamil("Rum", async (url) => {
    assert(url.includes("category=RUM"));
    return {
      ok: true,
      json: async () => ({
        total: 1,
        products: [
          {
            sku_id: 881,
            category: "RUM",
            volume_ml: 180,
            mrp_rupees: 230,
            name: "Old Monk Gold Reserve",
          },
        ],
      }),
    };
  });
  assert.equal(response[0].price, 230);
  await assert.rejects(tamil("Rum", async () => ({ ok: false })));
  for (const path of [
    "/",
    "/robots.txt",
    "/sitemap.xml",
    "/tools.js",
    "/party-budget-calculator",
    "/whatsapp-party-invitation",
    "/house-party-checklist",
  ]) {
    const res = await fetch(base + path);
    assert.equal(res.status, 200);
    if (path === "/sitemap.xml") {
      let xml = await res.text();
      assert.equal(xml.split("<loc>").length, 5);
      assert(!xml.includes("#"));
    }
  }
  console.log(
    "Quotes, ratings, price adapter fixtures and public SEO pages passed",
  );
  const party = {
    name: "Weekend 🎉",
    date: "2027-01-01",
    time: "20:30",
    place: "Chandigarh",
    state: "Planning",
    people: [],
    expenses: [],
    tasks: [],
    records: [],
  };
  const { id } = await a("create", { party });
  const get = async () => (await a("list")).list[0];
  const { link } = await get();
  assert.equal((await b("list")).list.length, 0);
  await b("delete", { id, rev: 1 }, 404);
  let guest = { name: "G", status: "Going", cap: 0, comment: "veg" };
  await g("reply", { link, rev: 1, guest });
  await h("reply", { link, rev: 1, guest: { ...guest, name: "H" } }, 409);
  await h("reply", { link, rev: 2, guest }, 400);
  await h("reply", { link, rev: 2, guest: { ...guest, name: "H", cap: 500 } });
  let x = await get();
  assert.equal(x.people.length, 2);
  assert.equal(x.people[0].cap, 0);
  assert(!x.people[0].key);
  const priv = link + "." + x.people[0].personal;
  const personal = await client()("view", { link: priv });
  assert.equal(personal.me.name, "G");
  assert(!personal.me.personal);
  await client()("view", { link: link + ".bad" }, 404);
  x.place = "New venue";
  x.tasks.push({ name: "Music", done: false, who: 0 });
  x.expenses.push({ name: "Dinner", who: 1, paid: true, cost: 200 });
  await a("save", { id, rev: x.rev, party: x });
  let view = await g("view", { link });
  assert.equal(view.place, "New venue");
  assert.equal(view.me.comment, "veg");
  assert(!view.people && !view.expenses && !view.records);
  assert.equal((await h("view", { link })).tasks.length, 0);
  await h("task", { link, index: 0, done: true, rev: view.rev }, 403);
  await g("task", { link, index: 0, done: true, rev: view.rev });
  assert((await get()).tasks[0].done);
  await a("save", { id, rev: x.rev, party: x }, 409);
  await g("reply", { link, rev: 5, guest: { ...guest, status: "Cancelled" } });
  x = await get();
  assert.equal(x.people.length, 2);
  assert.equal(x.people[0].status, "Cancelled");
  x.state = "Closed";
  await a("save", { id, rev: x.rev, party: x });
  await h("reply", { link, rev: 7, guest }, 409);
  await stop();
  await start();
  assert.equal((await get()).place, "New venue");
  await a("rotate", { id, rev: 7 });
  await g("view", { link }, 404);
  await client()("view", { link: priv }, 404);
  let y = await get();
  assert.notEqual(y.link, link);
  await a("logout");
  await a("list", {}, 401);
  await a("login", credentials);
  await a("delete", { id, rev: y.rev });
  assert.equal((await a("list")).list.length, 0);
  console.log(
    "Account isolation, invitations, RSVP, updates, conflicts, tasks, restart and revocation passed",
  );
} finally {
  await stop();
  rmSync(dir, { recursive: true, force: true });
}
