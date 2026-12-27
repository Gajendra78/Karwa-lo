import { init, q } from "./db.mjs";
import { catalogue } from "./catalogue.mjs";
import { randomBytes, createHash, timingSafeEqual } from "node:crypto";

const token = () => randomBytes(24).toString("hex"),
  hash = (x) => createHash("sha256").update(x).digest("hex");
function check(ok, msg = "Invalid party details", status = 400) {
  if (!ok) throw Object.assign(new Error(msg), { status });
}
function str(v, n = 55, optional = false) {
  check(
    typeof v === "string" && v.length <= n && (optional || v.trim()),
    "Check the text fields and their lengths.",
  );
  return v.trim();
}
function amount(n, min = 0) {
  check(
    Number.isSafeInteger(n) && n >= min && n <= 10000000,
    "Check the amount or ID.",
  );
  return n;
}
function guest(x) {
  check(
    x && ["Going", "Maybe", "Cancelled"].includes(x.status),
    "Choose an RSVP.",
  );
  return {
    name: str(x.name),
    cap: amount(x.cap),
    status: x.status,
    comment: str(x.comment ?? "", 240, true),
  };
}
function validate(p, prior = {}) {
  check(
    p &&
      /^\d{4}-\d{2}-\d{2}$/.test(p.date) &&
      Number.isFinite(Date.parse(p.date)) &&
      new Date(p.date).toISOString().slice(0, 10) === p.date &&
      /^([01]\d|2[0-3]):[0-5]\d$/.test(p.time),
    "Check date and time.",
  );
  check(["Planning", "Closed", "Cancelled"].includes(p.state));
  for (let a of [p.people, p.tasks, p.expenses, p.records])
    check(
      Array.isArray(a) &&
        a.length <= 300 &&
        a.every((x) => x && typeof x === "object"),
      "Maximum 300 entries per list.",
    );
  const ids = new Set(),
    names = new Set();
  const people = p.people.map((x) => {
    const id = amount(x.id),
      g = guest(x),
      key = g.name.toLowerCase();
    check(
      !ids.has(id) && !names.has(key),
      "That name is already taken. Use a nickname.",
    );
    ids.add(id);
    names.add(key);
    const old = prior.people?.find((y) => y.id === id);
    return { ...g, id, key: old?.key, personal: old?.personal || token() };
  });
  function item(x) {
    check(ids.has(x.who) || x.who === -1, "Choose a valid friend.");
    return { name: str(x.name), who: x.who };
  }
  const tasks = p.tasks.map((x) => ({ ...item(x), done: x.done === true }));
  const expenses = p.expenses.map((x) => {
    check(!x.paid || ids.has(x.who), "Choose who paid.");
    return { ...item(x), cost: amount(x.cost, 1), paid: x.paid === true };
  });
  const records = p.records.map((x) => {
    check(
      ids.has(x.from) && ids.has(x.to) && x.from !== x.to,
      "Remove related settlement records first.",
    );
    return { from: x.from, to: x.to, value: amount(x.value, 1) };
  });
  return {
    name: str(p.name),
    date: p.date,
    time: p.time,
    place: str(p.place, 160),
    management: prior.management || token(),
    shared: prior.shared === true,
    note: str(p.note ?? "", 500, true),
    state: p.state,
    people,
    tasks,
    expenses,
    records,
  };
}
const clean = (p) => ({ ...p, people: p.people.map(({ key, ...x }) => x) });
const access =
  "(owner=? OR id IN (SELECT party FROM host_devices WHERE device=?))";
async function listing(owner) {
  return (
    await q(
      "SELECT * FROM parties WHERE " + access + " ORDER BY rowid DESC",
    ).all(owner, owner)
  ).map((row) => ({
    ...clean(JSON.parse(row.body)),
    id: row.id,
    rev: row.rev,
    link: row.link,
  }));
}
async function update(row, p, rotate = false) {
  const res = await q(
    "UPDATE parties SET body=?,rev=rev+1,link=? WHERE id=? AND rev=?",
  ).run(JSON.stringify(p), rotate ? token() : row.link, row.id, row.rev);
  check(res.changes, "Plan changed. Refresh and try again.", 409);
}
const buckets = new Map();
function throttle(key, max) {
  let b = buckets.get(key);
  if (!b || b.until < Date.now()) {
    b = { until: Date.now() + 60000, n: 0 };
    buckets.set(key, b);
  }
  check(++b.n <= max, "Too many requests. Try again in one minute.", 429);
}
async function protect(key, max) {
  const now = Date.now();
  const result = await q(
    "INSERT INTO limits(id,n,until) VALUES (?,1,?) ON CONFLICT(id) DO UPDATE SET n=CASE WHEN until<=? THEN 1 ELSE n+1 END,until=CASE WHEN until<=? THEN excluded.until ELSE until END RETURNING n",
  ).get(hash(key), now + 60000, now, now);
  check(result.n <= max, "Try again in one minute.", 429);
}
async function measure(channel, action) {
  if (process.env.DISABLE_COUNTS === "1") return;
  const c = ["instagram", "youtube", "whatsapp", "google", "facebook"].includes(
    channel,
  )
    ? channel
    : "other";
  await q(
    "INSERT INTO reach VALUES(date('now'),?,?,1) ON CONFLICT(day,channel,action) DO UPDATE SET n=n+1",
  ).run(c, action);
}
const drinks = catalogue(q, check, token);
async function api(data, req, res) {
  const { op } = data;
  const cookies = Object.fromEntries(
    (req.headers.cookie || "").split("; ").map((x) => x.split("=")),
  );
  const cookie = (k, v, age) =>
    res.setHeader(
      "Set-Cookie",
      k +
        "=" +
        v +
        "; HttpOnly; SameSite=Lax; Path=/; Max-Age=" +
        age +
        (process.env.NODE_ENV === "production" ? "; Secure" : ""),
    );
  const ip = process.env.VERCEL
    ? String(req.headers["x-forwarded-for"] || "").split(",")[0]
    : req.socket?.remoteAddress;
  if (op === "visit") {
    check(
      [
        "party-budget-calculator",
        "house-party-checklist",
        "whatsapp-party-invitation",
      ].includes(data.page),
    );
    await measure(data.channel, data.page);
    return {};
  }
  throttle(ip, 1500);
  if (["view", "reply", "task"].includes(op)) {
    const [group, personal, extra] = str(data.link, 100).split(".");
    check(extra === undefined, "Invalid invite.", 404);
    const row = await q("SELECT * FROM parties WHERE link=?").get(group);
    check(row, "This invite has expired or was replaced.", 404);
    const p = JSON.parse(row.body);
    const key = cookies.kl_guest || token();
    const guestKey = hash(row.id + ":" + key);
    let me = p.people.find((x) =>
      personal ? x.personal === personal : x.key === guestKey,
    );
    if (personal) check(me, "Personal invitation no longer available.", 404);
    if (op !== "view") {
      check(p.state === "Planning", "This party is closed for changes.", 409);
      check(
        row.rev === data.rev,
        "The plan changed. Check the latest details and retry.",
        409,
      );
      if (op === "reply") {
        await protect("reply:" + ip, 120);
        const g = guest(data.guest);
        check(
          !p.people.some(
            (x) => x !== me && x.name.toLowerCase() === g.name.toLowerCase(),
          ),
          "Name already used. Try a nickname or contact the organiser.",
        );
        if (!me) {
          check(p.people.length < 300, "Guest list full.");
          me = {
            id: Math.max(-1, ...p.people.map((x) => x.id)) + 1,
            key: guestKey,
            personal: token(),
          };
          p.people.push(me);
        }
        Object.assign(me, g);
        cookie("kl_guest", key, 31536000);
      } else {
        const task = p.tasks[amount(data.index)];
        check(
          me && me.status === "Going" && task && task.who === me.id,
          "Only assigned guests can update this task.",
          403,
        );
        task.done = data.done === true;
      }
      await update(row, p);
      row.rev++;
    }
    const { name, date, time, place, note, state } = p;
    const budget = p.people.reduce(
      (a, x) => a + (x.status === "Going" ? x.cap : 0),
      0,
    );
    const byId = new Map(p.people.map((x) => [x.id, x.name]));
    const plan = p.shared
      ? {
          attendees: p.people.map(({ name, status }) => ({ name, status })),
          budget,
          expenses: p.expenses.map(({ name, cost, paid, who }) => ({
            name,
            cost,
            paid,
            assigned: byId.get(who) || "Unassigned",
          })),
          jobs: p.tasks.map(({ name, done, who }) => ({
            name,
            done,
            assigned: byId.get(who) || "Unassigned",
          })),
        }
      : null;
    return {
      plan,
      name,
      date,
      time,
      place,
      note,
      state,
      rev: row.rev,
      count: p.people.filter((x) => x.status === "Going").length,
      me: me ? guest(me) : null,
      tasks: p.tasks
        .map((x, index) => ({
          index,
          name: x.name,
          done: x.done,
          mine: !!me && me.id === x.who,
        }))
        .filter((x) => x.mine),
    };
  }
  check(
    [
      "create",
      "save",
      "delete",
      "list",
      "rotate",
      "claim",
      "drinks",
      "quote",
      "dropQuote",
      "rate",
      "rekey",
    ].includes(op),
    "Unknown action.",
  );
  const existing = /^[a-f0-9]{48}$/.test(cookies.kl_host || "");
  const device = existing ? cookies.kl_host : token();
  if (!existing) cookie("kl_host", device, 31536000);
  const user = "device:" + hash(device);
  if (cookies.kl_session) {
    const session = hash(cookies.kl_session);
    await q(
      "INSERT OR IGNORE INTO host_devices(party,device) SELECT id,? FROM parties WHERE owner IN (SELECT owner FROM sessions WHERE token=? AND expires>?)",
    ).run(user, session, Date.now());
    await q("DELETE FROM sessions WHERE token=?").run(session);
    res.setHeader(
      "Set-Cookie",
      [
        !existing
          ? "kl_host=" +
            device +
            "; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000" +
            (process.env.NODE_ENV === "production" ? "; Secure" : "")
          : "",
        "kl_session=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax",
      ].filter(Boolean),
    );
  }
  if (op === "claim") {
    const id = str(data.id),
      secret = str(data.secret);
    const row = await q("SELECT body,rev FROM parties WHERE id=?").get(id);
    const key = row && JSON.parse(row.body).management;
    check(
      key &&
        /^[a-f0-9]{48}$/.test(secret) &&
        timingSafeEqual(Buffer.from(secret), Buffer.from(key)),
      "Invalid organiser link.",
      404,
    );
    await q(
      "INSERT OR IGNORE INTO host_devices(party,device) SELECT id,? FROM parties WHERE id=? AND rev=?",
    ).run(user, id, row.rev);
    check(
      await q(
        "SELECT 1 AS ok FROM host_devices WHERE party=? AND device=?",
      ).get(id, user),
      "Plan changed. Reopen your organiser link.",
      409,
    );
    return { id };
  }
  if (["drinks", "quote", "dropQuote", "rate"].includes(op))
    return drinks(user, data);
  if (op === "create") {
    await protect("create:" + ip, 20);
    if (Math.random() < 0.1)
      await q("DELETE FROM limits WHERE until<?").run(Date.now());
    const fresh = validate(data.party);
    fresh.shared = true;
    await q("INSERT OR IGNORE INTO users(login) VALUES(?)").run(user);
    let id = token();
    const inserted = await q(
      "INSERT INTO parties SELECT ?,?,?,1,? WHERE (SELECT count(*) FROM parties WHERE owner=?)<100",
    ).run(id, user, token(), JSON.stringify(fresh), user);
    check(inserted.changes, "Maximum 100 saved parties.");
    try {
      await measure(data.channel, "party_created");
    } catch {
      console.warn("Stats write failed");
    }
    return { id };
  }
  if (["save", "rotate", "delete", "rekey"].includes(op)) {
    const row = await q("SELECT * FROM parties WHERE id=? AND " + access).get(
      str(data.id),
      user,
      user,
    );
    check(row, "Party unavailable.", 404);
    check(
      row.rev === data.rev,
      "Someone updated this party. Check the latest details and repeat your edit.",
      409,
    );
    const old = JSON.parse(row.body);
    if (op === "delete")
      check(
        (
          await q("DELETE FROM parties WHERE id=? AND rev=?").run(
            row.id,
            row.rev,
          )
        ).changes,
        "Party changed. Refresh first.",
        409,
      );
    else
      await update(
        row,
        op === "rotate"
          ? { ...old, shared: true, management: old.management || token() }
          : op === "rekey"
            ? { ...old, management: token() }
            : validate(data.party, old),
        op === "rotate",
      );
    if (op === "delete")
      await q("DELETE FROM host_devices WHERE party=?").run(row.id);
    return {};
  }
  check(op === "list", "Unknown action.");
  const stamp = hash(
    JSON.stringify(
      await q(
        "SELECT id,rev FROM parties WHERE " + access + " ORDER BY id",
      ).all(user, user),
    ),
  );
  return stamp === data.stamp
    ? { same: true }
    : { stamp, list: await listing(user) };
}
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Type", "application/json");
  try {
    check(
      req.method === "POST" &&
        req.headers["x-karwa"] === "1" &&
        (!req.headers["sec-fetch-site"] ||
          req.headers["sec-fetch-site"] === "same-origin"),
      "Invalid request.",
      403,
    );
    let raw = req.body;
    if (raw === undefined) {
      let chunks = [],
        size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        check(size < 1048576, "Request too large.", 413);
        chunks.push(chunk);
      }
      raw = Buffer.concat(chunks);
    }
    let data;
    try {
      data =
        typeof raw === "string" || Buffer.isBuffer(raw) ? JSON.parse(raw) : raw;
    } catch {
      check(false, "Bad JSON.");
    }
    check(
      data && typeof data === "object" && JSON.stringify(data).length < 1048576,
    );
    try {
      await init();
    } catch {
      res.statusCode = 503;
      res.end(
        JSON.stringify({
          error: "Database unavailable. Check Turso settings and redeploy.",
        }),
      );
      return;
    }
    res.end(JSON.stringify(await api(data, req, res)));
  } catch (e) {
    if (!e.status)
      console.error("Database request failed", e.code || "unknown");
    res.statusCode = e.status || 500;
    res.end(
      JSON.stringify({
        error: e.status ? e.message : "Could not save. Please retry.",
      }),
    );
  }
}
