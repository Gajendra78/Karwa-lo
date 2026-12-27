const $ = (s) => document.querySelector(s),
  D = $("dialog"),
  F = $("form"),
  I = (n) => icons[n],
  esc = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;"),
  money = (n) => "₹" + n.toLocaleString("en-IN");
document
  .querySelectorAll("[data-i]")
  .forEach((a) => (a.outerHTML = I(a.dataset.i)));
let now = new Date();
now.setDate(now.getDate() + ((5 - now.getDay() + 7) % 7 || 7));
let friday = [
  now.getFullYear(),
  String(now.getMonth() + 1).padStart(2, "0"),
  String(now.getDate()).padStart(2, "0"),
].join("-");
let db = { index: 0, list: [] },
  hostReady = false,
  stamp = "",
  viewer = null,
  busy = false,
  sequence = 0,
  creating = false;
let p,
  tab = 0,
  going,
  cap,
  spent,
  planned,
  shares,
  total,
  balances;
const sum = (a, f) => a.reduce((s, x) => s + f(x), 0),
  person = (id) => p.people.find((x) => x.id == id),
  name = (id) => esc(person(id)?.name || "Unassigned");
function split(group, bill) {
  let left = bill,
    result = {};
  group
    .slice()
    .sort((a, b) => a.cap - b.cap)
    .forEach((x, i) => {
      let v = Math.min(x.cap, Math.floor(left / (group.length - i)));
      result[x.id] = v;
      left -= v;
    });
  return result;
}
function calc() {
  p = db.list[db.index];
  going = p.people.filter((x) => x.status === "Going");
  cap = sum(going, (x) => x.cap);
  spent = sum(p.expenses, (x) => (x.paid ? x.cost : 0));
  total = sum(p.expenses, (x) => x.cost);
  planned = total - spent;
  shares = split(going, spent);
  balances = p.people.map((x) => ({
    id: x.id,
    v:
      sum(p.expenses, (e) => (e.paid && e.who === x.id ? e.cost : 0)) -
      (shares[x.id] || 0),
  }));
}
const date = () =>
    new Date(p.date + "T12:00").toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
  time = () =>
    new Date(p.date + "T" + p.time).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
const tabs = ["Overview", "Squad", "Expenses", "Tasks", "Settle up"],
  keys = ["layout-dashboard", "users", "wallet", "list-checks", "scale"];
const btn = (label, fn, cls = "link", icon = "") =>
  '<button type="button" class="' +
  cls +
  '" data-call="' +
  fn +
  '">' +
  (icon ? I(icon) : "") +
  label +
  "</button>";
const head = (title, key, color = "", action = "") =>
  '<div class="row"><span class="icon ' +
  color +
  '">' +
  I(key) +
  "</span><h2>" +
  title +
  "</h2>" +
  action +
  "</div>";
function render() {
  if (!db.list.length) return empty();
  calc();
  document.title = "Karwa Lo — ab to karwa lo.....";
  $("main").innerHTML =
    `<div class="hero"><img src="cheers.svg" alt=""><span class="badge">${p.state}</span><h1 class="${p.name.length < 10 ? "short" : ""}">${esc(p.name)}</h1><div class="row meta"><span>${I("calendar-days")}${date()}</span><span>${I("clock")}${time()}</span><span>${I("map-pin")}${esc(p.place)}</span></div><div class="row actions">${btn("Share invite", "invite()", "primary", "share-2") + btn("Edit party", "party(false)", "outline", "pencil")}</div></div>
 ${p.note ? `<p class="note message">${esc(p.note)}</p>` : ""}<nav>${tabs.map((x, i) => btn(x, "switchTab(" + i + ")", tab === i ? "active" : "", keys[i])).join("")}</nav>
 ${tab ? [null, squad, expenses, tasks, settle][tab]() : `<div class="grid"><div>${budget()}<div id="extra">${tasks()}</div></div>${squad()}</div>`}
 <div class="tools">${btn("Save private organiser link", "manageLink()", "outline")}</div><footer>Auto-refresh every 5 seconds · Manage from this browser · No login needed</footer>`;
}
function budget() {
  let max = Math.max(1, cap, total);
  return `<section>${head("Party budget", "wallet", "", btn("Add expense", "expense()", "push link", "plus"))}
 <div class="stats"><div><small>Total budget</small><strong>${money(cap)}</strong></div><div class="right"><small>${total > cap ? "Shortfall" : "Left to plan"}</small><strong style="color:${total > cap ? "#b14621" : "#14865e"}">${money(Math.abs(cap - total))}</strong></div></div>
 <div class="bar"><i style="width:${(spent / max) * 100}%"></i><i style="width:${(planned / max) * 100}%"></i></div><div class="row legend"><span>Spent <b>${money(spent)}</b></span><span>Planned <b>${money(planned)}</b></span><span>Free <b>${money(Math.max(0, cap - total))}</b></span></div>
 <div class="note ${total > cap ? "warn" : ""}">${total > cap ? "Short by " + money(total - cap) + ". Trim the plan or ask a friend to raise their limit." : !going.length ? "Add your friends and their spending limits to get started." : "<b>Sab included!</b> Everyone can join, even at ₹0. Costs split equally up to each friend’s limit."}</div>
 ${tab === 2 ? "" : btn("View expenses", "switchTab(2)", "outline full")}</section>`;
}
function squad() {
  return `<section>${head("The squad", "users", "pink", '<b class="count">' + going.length + "</b>" + btn("Add friend", "friend()", "push link", "plus"))}
 ${tab ? "<p>Only “Going” counts toward the budget. Tap a friend to change their limit or RSVP. ₹0 is welcome.</p>" : ""}
 ${p.people.map((x, i) => `<button class="item" data-call="friend(${i})"><span class="avatar" style="background:${["#e5d9ff", "#ffd8e8", "#ffedb6", "#baf2df", "#cfe6ff", "#ffd7c0"][i % 6]}">${esc(x.name[0].toUpperCase())}</span><b>${esc(x.name)}</b><span class="push muted" style="color:${x.status === "Going" ? "#14785a" : "#736d83"}">${x.status}</span><b style="min-width:72px;text-align:right">${x.status === "Going" ? money(x.cap) : "—"}</b>${I("pencil")}</button>`).join("") || '<p class="empty">Who’s coming? Add a friend to start.</p>'}
 <small>Amounts are spending limits, not payments.</small></section>`;
}
function owner(x) {
  return (
    name(x.who) +
    (person(x.who) && person(x.who).status !== "Going" ? " · Reassign" : "")
  );
}
function tasks() {
  return `<section>${head("To-do list", "list-checks", "green", btn("Add task", "task()", "push link", "plus"))}<small>${p.tasks.filter((x) => x.done).length} of ${p.tasks.length} done</small>${p.tasks.map((x, i) => `<div class="row item"><input type="checkbox" aria-label="Complete task" ${x.done ? "checked" : ""} data-task="${i}"><div class="${x.done ? "done" : ""}">${esc(x.name)}<small>${x.done ? name(x.who) : owner(x)}</small></div>${btn("Edit", "task(" + i + ")", "push link")}</div>`).join("") || '<p class="empty">Add food, music, rides or cleanup.</p>'}</section>`;
}
function expenses() {
  return (
    budget() +
    `<section style="margin-top:20px"><div class="row"><h2>Expense list</h2>${btn("Drinks finder", "finder()", "push outline")}</div><p>Tap a planned item to mark it paid or update the final price.</p>${p.expenses.map((x, i) => `<button class="item" data-call="expense(${i})"><div>${esc(x.name)}<small>${x.paid ? "Paid by " + name(x.who) : "Planned · " + owner(x)}</small></div><b class="push">${money(x.cost)}</b>${I("pencil")}</button>`).join("") || '<p class="empty">No expenses yet.</p>'}</section>`
  );
}
function transfers(b) {
  let a = b.filter((x) => x.v > 0).map((x) => ({ ...x })),
    out = [];
  for (let x of b) {
    let due = -x.v;
    for (let y of a) {
      let v = Math.min(y.v, due);
      if (v > 0) {
        out.push([x.id, y.id, v]);
        due -= v;
        y.v -= v;
      }
    }
  }
  return out;
}
function modal(title, body, submit, label = "Save changes", remove) {
  F.innerHTML =
    '<div class="row"><h2>' +
    title +
    "</h2>" +
    btn("×", "closeDialog()", "push outline") +
    "</div>" +
    body +
    '<div id="error" role="alert"></div>' +
    (submit ? '<button class="primary full">' + label + "</button>" : "") +
    (remove ? btn("Delete", "erase()", "danger full") : "");
  window.erase = () => {
    if (confirm("Delete this entry?")) {
      let msg = remove();
      if (msg) $("#error").textContent = msg;
      else save();
    }
  };
  F.onsubmit = (e) => {
    e.preventDefault();
    if (!submit) return;
    let data = Object.fromEntries(new FormData(F));
    for (let k in data)
      if (!(data[k] = data[k].trim()) && k !== "note")
        return ($("#error").textContent = "Please fill in all fields.");
    let msg = submit(data);
    if (msg) $("#error").textContent = msg;
    else save();
  };
  D.showModal();
}
const field = (label, k, v = "", type = "text", min = 0) =>
  `<label>${label}<input required name="${k}" type="${type}" value="${esc(v)}" ${type === "number" ? 'min="' + min + '" max="10000000" step="1"' : 'maxlength="55"'}></label>`;
const select = (label, k, v, opts) =>
  "<label>" +
  label +
  '<select name="' +
  k +
  '">' +
  opts
    .map(
      ([id, n]) =>
        '<option value="' +
        id +
        '" ' +
        (v == id ? "selected" : "") +
        ">" +
        esc(n) +
        "</option>",
    )
    .join("") +
  "</select></label>";
const who = (x) =>
  select("Friend", "who", x?.who ?? -1, [
    [-1, "Unassigned"],
    ...p.people.map((y) => [y.id, y.name + " · " + y.status]),
  ]);
function parties() {
  modal(
    "My parties",
    db.list
      .map((x, i) =>
        btn(
          esc(x.name) +
            (x.sample ? " (sample)" : "") +
            (i === db.index ? " ✓" : ""),
          "openParty(" + i + ")",
          "item",
        ),
      )
      .join("") +
      btn("Import old party", "importOld()", "outline full") +
      btn("New party", "party(true)", "primary full", "plus"),
  );
}
function party(fresh) {
  let x = fresh ? { date: friday, time: "20:00" } : p;
  modal(
    fresh ? "New party" : "Edit party",
    field("Party name", "name", x.name) +
      field("Date", "date", x.date, "date") +
      field("Time", "time", x.time, "time") +
      field("Location", "place", x.place) +
      select("RSVP status", "state", x.state || "Planning", [
        ["Planning", "Open for replies"],
        ["Closed", "Closed"],
        ["Cancelled", "Cancelled"],
      ]) +
      '<label>Message for guests (optional)<textarea name="note" maxlength="180" placeholder="Bring a board game, dinner at 9…">' +
      esc(x.note || "") +
      "</textarea></label>" +
      "<small>Anyone with your group link can see the venue, squad, tasks, shared budget and expenses. Keep private info out of these fields.</small>",
    (d) => {
      if (fresh) {
        creating = true;
        db.index =
          db.list.push({
            ...d,
            records: [],
            people: [],
            tasks: [],
            expenses: [],
          }) - 1;
        tab = 0;
      } else Object.assign(p, d);
    },
    fresh ? "Create party" : "Save changes",
    !fresh
      ? () => {
          removing = true;
        }
      : null,
  );
}
function friend(i) {
  let x = p.people[i];
  modal(
    x ? "Edit friend" : "Add friend",
    (x?.personal
      ? btn(
          "Personal invite",
          "personalInvite(" + i + ")",
          "outline full",
          "share-2",
        )
      : "") +
      field("Name", "name", x?.name) +
      (x?.comment ? "<p class=note>" + esc(x.comment) + "</p>" : "") +
      field("Maximum contribution (₹)", "cap", x?.cap ?? 0, "number") +
      "<small>₹0 is fine. They can help with a task instead.</small>" +
      select(
        "RSVP",
        "status",
        x?.status,
        ["Going", "Maybe", "Cancelled"].map((v) => [v, v]),
      ),
    (d) => {
      if (
        p.people.some(
          (y) => y !== x && y.name.toLowerCase() === d.name.toLowerCase(),
        )
      )
        return "Use a different name or nickname.";
      d.cap = +d.cap;
      if (x) Object.assign(x, d);
      else
        p.people.push({
          ...d,
          id: nextId(),
        });
    },
    x ? "Save changes" : "Add friend",
    x
      ? () => {
          if (
            [...p.tasks, ...p.expenses, ...p.records].some(
              (y) => y.who === x.id || y.from === x.id || y.to === x.id,
            )
          )
            return "Reassign their entries first, or change RSVP to Cancelled.";
          p.people.splice(i, 1);
        }
      : null,
  );
}
function expense(i) {
  entry(i, true);
}
function task(i) {
  entry(i, false);
}
function entry(i, cost) {
  let list = cost ? p.expenses : p.tasks,
    x = list[i],
    kind = cost ? "expense" : "task";
  modal(
    (x ? "Edit " : "Add ") + kind,
    field(cost ? "What’s it for?" : "What needs doing?", "name", x?.name) +
      (cost
        ? field("Amount (₹)", "cost", x?.cost, "number", 1) +
          select("Status", "paid", x?.paid ? "yes" : "no", [
            ["no", "Planned"],
            ["yes", "Paid"],
          ])
        : "") +
      who(x),
    (d) => {
      d.who = +d.who;
      if (cost) {
        d.cost = +d.cost;
        d.paid = d.paid === "yes";
        if (d.paid && d.who < 0) return "Select who paid the bill.";
      }
      if (x) Object.assign(x, d);
      else list.push(d);
    },
    x ? "Save changes" : "Add " + kind,
    x
      ? () => {
          list.splice(i, 1);
        }
      : null,
  );
}
let removing = false;
const nextId = () => Math.max(-1, ...p.people.map((x) => x.id)) + 1;
const statusMsg = (m) => ($("#status").textContent = m);
const link = () => location.hash.slice(1);
const closeDialog = () => D.close();
function switchTab(n) {
  tab = n;
  render();
}
function openParty(i) {
  D.close();
  db.index = i;
  tab = 0;
  render();
}
function header(on) {
  document.querySelectorAll("header button").forEach((x) => (x.hidden = !on));
}
function empty() {
  p = null;
  $("main").innerHTML =
    `<div class="hero"><img src="cheers.svg" alt=""><span class="badge">No login needed</span><h1>Party kab hai?</h1><div class="actions">${btn("Plan a party", "party(true)", "primary", "plus")}</div></div>
 <section><h2>Let’s make a plan</h2><p>Choose a time and venue, then share one link. Friends can RSVP with their own budget, even ₹0. You can add expenses and assign tasks once they reply.</p><p class="note">Share the guest link on WhatsApp. Keep the private organiser link for editing on another device.</p></section>`;
}
function settle() {
  let net = balances.map((x) => ({ ...x }));
  for (let r of p.records) {
    net.find((x) => x.id === r.from).v += r.value;
    net.find((x) => x.id === r.to).v -= r.value;
  }
  let remaining = transfers(net);
  return `<section>${head("Settle up", "scale")}<p>Paid expenses only. Record money already exchanged in person. No money moves through this app.</p>
 ${spent > cap ? '<div class="note warn">Short by ' + money(spent - cap) + ". Agree on coverage first.</div>" : remaining.map(([a, b, v]) => '<div class="item row">' + name(a) + " owes " + name(b) + " " + money(v) + btn("Record", "record(" + a + "," + b + "," + v + ")", "push outline") + "</div>").join("") || '<p class="note">All square. No transfers needed.</p>'}
 <h3>Manual records</h3>${p.records.map((x, i) => '<div class="row item">' + name(x.from) + " gave " + name(x.to) + " " + money(x.value) + btn("Undo", "undo(" + i + ")", "push danger") + "</div>").join("") || "No exchanges recorded."}
 <h3>Expense breakdown</h3>${balances.map((x) => '<div class="item row">' + name(x.id) + '<span class="push">Paid ' + money(x.v + (shares[x.id] || 0)) + " · Share " + money(shares[x.id] || 0) + "</span></div>").join("")}</section>`;
}
function record(a, b, max) {
  modal(
    "Record cash exchange",
    "<p>" +
      name(a) +
      " gave money to " +
      name(b) +
      "</p>" +
      field("Received (₹)", "value", max, "number", 1),
    (x) => {
      if (+x.value > max) return "Amount exceeds balance.";
      p.records.push({ from: a, to: b, value: +x.value });
    },
    "Confirm received",
  );
}
function undo(i) {
  if (confirm("Remove this manual record?")) {
    p.records.splice(i, 1);
    save();
  }
}
async function api(op, data = {}) {
  let res = await fetch("/api/karwa", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Karwa": "1" },
    body: JSON.stringify({
      op,
      ...data,
      channel:
        op === "create"
          ? new URLSearchParams(location.search).get("utm_source")
          : undefined,
    }),
    signal: AbortSignal.timeout(16000),
  });
  let obj = await res.json();
  if (!res.ok)
    throw Object.assign(new Error(obj.error), { status: res.status });
  return obj;
}
async function sync(force = false, id) {
  if (!force && (busy || D.open || document.hidden)) return;
  const seq = ++sequence,
    hash = link();
  try {
    const result = hash
      ? await api("view", { link: hash })
      : await api("list", { stamp: force ? "" : stamp });
    if (seq !== sequence || hash !== link() || (!force && (busy || D.open)))
      return;
    if ($("#status").dataset.network) {
      statusMsg("");
      delete $("#status").dataset.network;
    }
    if (hash) {
      if (force || viewer?.rev !== result.rev) {
        viewer = result;
        guestPage();
      }
    } else if (!result.same) {
      const current = id || p?.id;
      hostReady = true;
      stamp = result.stamp;
      db.list = result.list;
      db.index = Math.max(
        0,
        db.list.findIndex((x) => x.id === current),
      );
      header(true);
      render();
    }
  } catch (e) {
    if (seq !== sequence) return;
    if (e.status === 404 && hash) {
      viewer = null;
      $("main").innerHTML =
        '<section><h2>Invite unavailable</h2><p>Ask the host for the latest link.</p><a href="/">Create your own party</a></section>';
      return;
    }
    $("#status").dataset.network = "1";
    statusMsg(e.status === 503 ? e.message : "Cannot refresh. Reconnecting…");
  }
}
async function change(fn, id) {
  if (busy) return;
  busy = true;
  ++sequence;
  statusMsg("");
  D.close();
  let message = "",
    created = false;
  try {
    const result = await fn();
    created = !!result?.id;
    id = result?.id || id;
  } catch (e) {
    message = e.status
      ? e.message
      : "Could not confirm the change. Check the latest data before retrying.";
  } finally {
    stamp = "";
    await sync(true, id);
    busy = false;
    if (message) statusMsg(message);
    else if (created && id === p?.id) invite();
    else if (created)
      statusMsg(
        "Could not reopen the saved party. Check browser cookies and refresh.",
      );
  }
}
function save() {
  const op = creating ? "create" : removing ? "delete" : "save";
  creating = removing = false;
  const party = db.list[db.index],
    payload = { id: party.id, rev: party.rev, party };
  return change(() => api(op, payload), party.id);
}
async function manageLink() {
  if (!p.management) {
    await change(() => api("rekey", { id: p.id, rev: p.rev }), p.id);
    if (!p?.management) return;
  }
  modal(
    "Private organiser link",
    '<p class="note warn">Save this in a private place. Anyone opening it can edit or delete this party. Never post it in the group.</p><input readonly id="privateURL" aria-label="Private organiser link" value="' +
      esc(location.origin + "/#manage=" + p.id + "." + p.management) +
      '">' +
      btn("Copy private link", "copyPrivate()", "primary full", "copy") +
      btn("Back to guest invite", "invite()", "outline full"),
  );
}
async function copyPrivate() {
  const el = $("#privateURL");
  try {
    await navigator.clipboard.writeText(el.value);
    $("#error").textContent = "Private link copied. Keep it safe.";
  } catch {
    el.select();
    $("#error").textContent = "Copy this selected link.";
  }
}
function personalInvite(i) {
  invite(p.people[i].personal);
}
function invite(personal) {
  const url =
    location.origin + "/#" + p.link + (personal ? "." + personal : "");
  modal(
    personal ? "Private RSVP link" : "Invite your squad",
    (personal
      ? '<p class="note warn">Send only to this friend. Anyone with this personal link can view and edit their reply, spending limit and assigned tasks.</p>'
      : p.shared
        ? "<p>Share on WhatsApp. Everyone with this link can see the latest venue, squad, tasks, budget and expenses, and reply without signing in.</p>"
        : '<p class="note warn">Legacy invite with limited details. Replace the link below to share the full plan.</p>') +
      '<label>Party link<input readonly id="shareURL" value="' +
      esc(url) +
      '"></label>' +
      btn("Share on WhatsApp", "whatsapp()", "primary full", "share-2") +
      btn("Copy guest link", "copyLink()", "outline full", "copy") +
      btn("Preview invitation", "preview()", "outline full") +
      btn("Replace link", "rotate()", "danger full") +
      "<small>Replace disables old guest links. Existing RSVPs remain.</small>" +
      (personal
        ? ""
        : btn("Save private organiser link", "manageLink()", "outline full")),
  );
}
function preview() {
  window.open($("#shareURL").value, "_blank", "noopener");
}
async function copyLink() {
  try {
    await navigator.clipboard.writeText($("#shareURL").value);
    $("#error").textContent = "Copied!";
  } catch {
    $("#shareURL").select();
    $("#error").textContent = "Copy selected text.";
  }
}
function whatsapp() {
  window.open(
    "https://wa.me/?text=" +
      encodeURIComponent(
        "🎉 " + p.name + "\nLatest details & RSVP 👇\n" + $("#shareURL").value,
      ),
    "_blank",
    "noopener",
  );
}
function rotate() {
  if (confirm("Invalidate the current invite and generate a new one?"))
    change(() => api("rotate", { id: p.id, rev: p.rev }), p.id);
}
function publicPlan(plan) {
  if (!plan) return "";
  const paid = sum(plan.expenses, (x) => (x.paid ? x.cost : 0)),
    total = sum(plan.expenses, (x) => x.cost),
    left = plan.budget - total;
  return `<div class="grid"><div>
 <section>${head("Party budget", "wallet")}
 <div class="stats"><div><small>Total budget</small><strong>${money(plan.budget)}</strong></div><div><small>${left < 0 ? "Shortfall" : "Left to plan"}</small><strong>${money(Math.abs(left))}</strong></div></div>
 <p class="note ${left < 0 ? "warn" : ""}">Paid ${money(paid)} · Planned ${money(total - paid)}</p>
 ${plan.expenses.map((x) => '<div class="item row"><div>' + esc(x.name) + "<small>" + (x.paid ? "Paid by " : "Planned · ") + esc(x.assigned) + '</small></div><b class="push">' + money(x.cost) + "</b></div>").join("") || "<p>No expenses yet.</p>"}</section>
 <section>${head("Party checklist", "list-checks", "green")}${plan.jobs.map((t) => '<div class="item row"><div>' + esc(t.name) + "<small>" + esc(t.assigned) + '</small></div><b class="push">' + (t.done ? "Done" : "To do") + "</b></div>").join("") || "<p>No tasks yet.</p>"}</section></div>
 <section>${head("The squad", "users", "pink")}${plan.attendees.map((x, i) => '<div class="item row"><span class="avatar">' + esc(x.name[0]) + "</span><b>" + esc(x.name) + '</b><span class="push">' + esc(x.status) + "</span></div>").join("") || "<p>Be the first to RSVP.</p>"}</section></div>`;
}
function guestPage() {
  header(false);
  let x = viewer,
    me = x.me,
    open = x.state === "Planning";
  document.title = x.name + " | Karwa Lo";
  $("main").innerHTML =
    `<div class="hero"><img src="cheers.svg" alt=""><span class="badge">${open ? "You’re invited!" : x.state}</span><h1>${esc(x.name)}</h1><div class="row meta"><span>${I("calendar-days")}${new Date(x.date + "T12:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</span><span>${I("clock")}${esc(x.time)}</span><span>${I("map-pin")}${esc(x.place)}</span></div>
 <div class="actions">${open ? btn(me ? "Edit my RSVP" : "RSVP now", "reply()", "primary", "users") : "Replies are closed."}</div></div>
 <section><h2>${x.count} going</h2><p class="message">${esc(x.note || "Bas tum aa jao! 🎉")}</p>${me ? '<p class="note">' + esc(me.name) + " · " + me.status + " · Your limit " + money(me.cap) + "</p>" : "<p>₹0 is welcome. Your limit is hidden from other guests. Keep personal links private.</p>"}
 <small>Time at the venue · Keep this link and use the same browser to edit your reply.</small></section>
 ${x.tasks.length ? "<section><h2>Your tasks</h2>" + x.tasks.map((t) => '<label class="row item"><input type="checkbox" data-guest="' + t.index + '" ' + (t.done ? "checked " : "") + (open && me?.status === "Going" ? "" : "disabled") + ">" + esc(t.name) + "</label>").join("") + "</section>" : ""}
 ${publicPlan(x.plan)}<footer>Updates every 5 seconds · <a href="/">Organise your own party</a></footer>`;
}
function reply() {
  const x = viewer.me || {};
  modal(
    "Your RSVP",
    field("Your name or nickname", "name", x.name) +
      select(
        "Attendance",
        "status",
        x.status || "Going",
        ["Going", "Maybe", "Cancelled"].map((s) => [s, s]),
      ) +
      field("Maximum contribution (₹)", "cap", x.cap || 0, "number") +
      '<small>Your name and RSVP are visible to the group. Your limit and notes are shared with the organiser.</small><label>Food preferences, ride or other notes<textarea name="note" maxlength="240">' +
      esc(x.comment || "") +
      "</textarea></label>",
    (d) => {
      change(() =>
        api("reply", {
          link: link(),
          rev: viewer.rev,
          guest: { ...d, cap: +d.cap, comment: d.note },
        }),
      );
      return "Saving…";
    },
    "Save RSVP",
  );
}
const calls = {
  finder,
  importOld,
  importOne,
  personalInvite,
  manageLink,
  copyPrivate,
  party,
  parties,
  invite,
  openParty,
  friend,
  expense,
  task,
  record,
  undo,
  closeDialog,
  switchTab,
  erase: () => window.erase(),
  reply,
  whatsapp,
  preview,
  rotate,
  copyLink,
};
document.addEventListener("click", (e) => {
  const action = e.target.closest("[data-call]")?.dataset.call;
  if (!action || busy) return;
  const m = /^([a-zA-Z]+)\(([0-9,truefals]*)\)$/.exec(action);
  if (m && Object.hasOwn(calls, m[1]))
    calls[m[1]](...JSON.parse("[" + m[2] + "]"));
});
document.addEventListener("change", (e) => {
  const el = e.target;
  if (busy) return;
  if (el.hasAttribute("data-task")) {
    p.tasks[+el.dataset.task].done = el.checked;
    save();
  }
  if (el.hasAttribute("data-guest"))
    change(() =>
      api("task", {
        link: link(),
        index: +el.dataset.guest,
        done: el.checked,
        rev: viewer.rev,
      }),
    );
});
async function route() {
  D.close();
  header(false);
  viewer = null;
  hostReady = false;
  statusMsg("");
  $("main").innerHTML = "<p>Opening Karwa Lo…</p>";
  if (location.hash.startsWith("#manage=")) {
    const [id, secret] = location.hash.slice(8).split(".");
    history.replaceState(null, "", location.pathname);
    const seq = ++sequence;
    busy = true;
    try {
      await api("claim", { id, secret });
      if (seq === sequence) await sync(true, id);
    } catch (e) {
      if (seq === sequence)
        $("main").innerHTML =
          "<section><h2>Cannot open organiser link</h2><p>" +
          esc(e.message) +
          '</p><a href="/">Back to Karwa Lo</a></section>';
    } finally {
      busy = false;
    }
    return;
  }
  sync(true);
}
window.addEventListener("hashchange", route);
setInterval(() => {
  if (link() || (hostReady && db.list.length) || $("#status").dataset.network)
    sync();
}, 5000);
route();

let imports = [];
function importOld() {
  modal(
    "Import a previous party",
    '<p>Use your private export from Karwa Lo V1 or V2. Pick one party to create a new live link.</p><input id="oldfile" type="file" accept=".json"><div id="choices"></div>',
  );
  $("#oldfile").onchange = async (e) => {
    try {
      const f = e.target.files[0];
      if (!f || f.size > 5000000) throw Error();
      const { list } = JSON.parse(await f.text());
      if (!Array.isArray(list) || !list.length) throw Error();
      imports = list;
      $("#choices").innerHTML = list
        .map((x, i) =>
          btn(
            esc(x.name) + " · " + esc(x.date),
            "importOne(" + i + ")",
            "item",
          ),
        )
        .join("");
    } catch {
      $("#error").textContent = "Select a valid export (up to 5 MB).";
    }
  };
}
function importOne(i) {
  const item = imports[i];
  imports = [];
  change(() =>
    api("create", { party: { ...item, state: "Planning", records: [] } }),
  );
}

function finder() {
  modal(
    "Drinks finder",
    '<p>For adults of legal drinking age where alcohol is permitted. This is a planning estimate. Confirm local rules and prices before relying on it.</p><label class="row"><input type="checkbox" id="eligible">I meet these conditions</label><div id="finder"></div>',
  );
  const root = $("#finder");
  let items = [],
    request = 0;
  const value = (k) => root.querySelector("#" + k).value;
  const options = (s) =>
    s
      .split("|")
      .map((v) => "<option>" + v + "</option>")
      .join("");
  $("#eligible").onchange = (e) => {
    request++;
    root.innerHTML = "";
    items = [];
    if (!e.target.checked) return;
    root.innerHTML = `<div class="note">Available after planned expenses <b>${money(Math.max(0, cap - total))}</b>. Only listed regions have reference data. Other locations use your private quotes.</div>
 <div class="filters"><label>State / UT<select id="state">${options("Odisha|Kerala|Tamil Nadu|Chandigarh|Punjab|Haryana|Delhi|Uttarakhand|Andhra Pradesh|Arunachal Pradesh|Assam|Bihar|Chhattisgarh|Goa|Gujarat|Himachal Pradesh|Jharkhand|Karnataka|Madhya Pradesh|Maharashtra|Manipur|Meghalaya|Mizoram|Nagaland|Rajasthan|Sikkim|Telangana|Tripura|Uttar Pradesh|West Bengal|Jammu and Kashmir|Ladakh|Puducherry|Lakshadweep|Andaman and Nicobar Islands|Dadra and Nagar Haveli and Daman and Diu")}</select></label>
 <label>Type<select id="type">${options("Whisky|Rum|Vodka|Gin|Brandy|Beer|Wine|Other")}</select></label>
 <label>Min ₹<input id="min" type="number" min="0" value="0"></label><label>Max ₹<input id="max" type="number" min="0" placeholder="Any price"></label>
 <label>Size in ml<input id="size" type="number" placeholder="Any size"></label><label>Min stars<select id="score"><option value="0">Any</option>${options("3|3.5|4|4.5|5")}</select></label></div>
 <label>Search<input id="term" placeholder="Brand name"></label>
 <label class="row"><input id="fit" type="checkbox">Within remaining budget only</label>
 <label>Show first<select id="sort">${options("Highest rated|Lowest price|Highest price")}</select></label>
 <details><summary>Add your own local quote</summary><label>Product<input id="brand" maxlength="42"></label><div class="filters"><label>ml<input type="number" id="ml"></label><label>Price ₹<input type="number" id="price"></label></div><button type="button" id="addQuote" class="outline">Save private quote</button></details>
 <p id="src" class="muted"></p><div id="listings"></div>`;
    for (const k of ["state", "type"]) $("#" + k).onchange = () => load();
    for (const k of ["min", "max", "size", "score", "term", "fit", "sort"])
      $("#" + k).oninput = () => show();
    $("#addQuote").onclick = () =>
      load("quote", {
        name: value("brand"),
        ml: +value("ml"),
        price: +value("price"),
      });
    load();
  };
  async function load(op = "drinks", data = {}) {
    const ticket = ++request;
    $("#src").textContent = "Checking prices…";
    items = [];
    $("#listings").innerHTML = "";
    try {
      const r = await api(op, {
        adult: true,
        state: value("state"),
        type: value("type"),
        ...data,
      });
      if (ticket !== request || !root.isConnected) return;
      items = r.items;
      $("#src").innerHTML =
        esc(r.notice) +
        " " +
        (r.url
          ? '<a target="_blank" rel="noopener" href="' +
            esc(r.url) +
            '">Price source</a> · Partial list. Ratings are from participating browsers.'
          : "Private quotes only. No verified feed here.");
      if (op === "quote") {
        $("#brand").value = "";
        $("#src").prepend("Saved. ");
      }
      show();
    } catch (e) {
      if (ticket === request && root.isConnected)
        $("#src").textContent = e.message;
    }
  }
  function show() {
    const min = +value("min"),
      max = value("max") ? +value("max") : Infinity,
      stars = +value("score");
    const results = items.filter(
      (x) =>
        x.price >= min &&
        x.price <= max &&
        (!$("#fit").checked || x.price <= cap - total) &&
        (!value("size") || x.ml === +value("size")) &&
        (x.rating || 0) >= stars &&
        x.name.toLowerCase().includes(value("term").toLowerCase().trim()),
    );
    results.sort((a, b) =>
      value("sort") === "Lowest price"
        ? a.price - b.price
        : value("sort") === "Highest price"
          ? b.price - a.price
          : (b.rating || 0) - (a.rating || 0) ||
            (b.votes || 0) - (a.votes || 0) ||
            a.price - b.price,
    );
    const box = $("#listings");
    box.innerHTML =
      min > max
        ? "Minimum exceeds maximum."
        : results.length
          ? results.length + " matches"
          : "No matches. Adjust the filters or enter a local quote.";
    let cursor = 0;
    function more() {
      for (const x of results.slice(cursor, cursor + 12)) {
        const card = document.createElement("article");
        card.innerHTML = `<b>${esc(x.name)}</b><p>${x.ml} ml · <b>${money(x.price)}</b> · ${x.rating ? "★ " + x.rating.toFixed(1) + " (" + x.votes + ")" : "Unrated"}</p><small>${esc(x.source)}</small><div class="row actions"><button type="button" class="outline">Plan expense</button>${x.own ? '<button type="button" class="danger">Remove</button>' : '<select aria-label="Your rating"><option value="">Rate</option>' + [1, 2, 3, 4, 5].map((v) => '<option value="' + v + '" ' + (v === x.mine ? "selected" : "") + ">" + v + " ★</option>").join("") + "</select>"}</div>`;
        card.querySelector("button").onclick = () => {
          if (
            confirm(
              "Add " +
                money(x.price) +
                " as a shared planned expense? " +
                (x.price > cap - total
                  ? "This exceeds the remaining budget. "
                  : "") +
                "Paid expenses are split across all confirmed guests up to their limits.",
            )
          ) {
            p.expenses.push({
              name: x.name.slice(0, 38) + " · " + x.ml + " ml",
              paid: false,
              cost: x.price,
              who: -1,
            });
            save();
          }
        };
        if (x.own)
          card.querySelector(".danger").onclick = () =>
            load("dropQuote", { id: x.id });
        else
          card.querySelector("select").onchange = (e) => {
            if (e.target.value)
              load("rate", { id: x.id, score: +e.target.value });
          };
        box.append(card);
      }
      cursor += 12;
      if (cursor < results.length) {
        const next = document.createElement("button");
        next.type = "button";
        next.textContent = "Show more";
        next.onclick = () => {
          next.remove();
          more();
        };
        box.append(next);
      }
    }
    more();
  }
}
