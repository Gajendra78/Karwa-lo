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
let db = {
    index: 0,
    list: [
      {
        name: "Friday Night Chill",
        date: friday,
        time: "20:00",
        place: "Rahul’s place",
        sample: true,
        people: ["Rahul", "Priya", "Aman", "Simran", "Kabir", "Neha"].map(
          (name, id) => ({
            name,
            id,
            cap: [1500, 1000, 500, 1000, 0, 1000][id],
            status: "Going",
          }),
        ),
        expenses: [
          { name: "Pizza & snacks", cost: 1800, who: 0, paid: true },
          { name: "Cold drinks", cost: 600, who: 1, paid: true },
          { name: "Dinner", cost: 1500, who: 2 },
          { name: "Cab home", cost: 400, who: 3 },
        ],
        tasks: [
          "Book the food delivery",
          "Bring cups & ice",
          "Make a playlist",
          "Arrange rides home",
          "Clean up together",
        ].map((name, i) => ({ name, who: [0, 1, 4, 3, -1][i], done: i === 0 })),
      },
    ],
  },
  local = true;
try {
  db = JSON.parse(localStorage.karwalo || "null") || db;
} catch {
  local = false;
}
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
function save() {
  try {
    localStorage.karwalo = JSON.stringify(db);
    local = true;
  } catch {
    local = false;
  }
  D.close();
  render();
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
  '" onclick="' +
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
  calc();
  if (location.hash) return guestView();
  document.title = "Karwa Lo — ab to karwa lo.....";
  $("main").innerHTML =
    `<div class="hero"><img src="cheers.svg" alt=""><span class="badge">${new Date(p.date + "T" + p.time) < new Date() ? "Party started" : "Planning"}</span><h1 class="${p.name.length < 10 ? "short" : ""}">${esc(p.name)}</h1><div class="row meta"><span>${I("calendar-days")}${date()}</span><span>${I("clock")}${time()}</span><span>${I("map-pin")}${esc(p.place)}</span></div><div class="row actions">${btn("Share invite", "invite()", "primary", "share-2") + btn("Edit party", "party(false)", "outline", "pencil")}</div></div>
 <nav>${tabs.map((x, i) => btn(x, "tab=" + i + ";render()", tab === i ? "active" : "", keys[i])).join("")}</nav>
 ${tab ? [null, squad, expenses, tasks, settle][tab]() : `<div class="grid"><div>${budget()}<div id="extra">${tasks()}</div></div>${squad()}</div>`}
 <footer>${p.sample ? "Editable sample party · " : ""}${local ? "Saved in this browser only" : "Storage unavailable. Changes will be lost on reload."}</footer>`;
}
function budget() {
  let max = Math.max(1, cap, total);
  return `<section>${head("Party budget", "wallet", "", btn("Add expense", "expense()", "push link", "plus"))}
 <div class="stats"><div><small>Total budget</small><strong>${money(cap)}</strong></div><div class="right"><small>${total > cap ? "Shortfall" : "Left to plan"}</small><strong style="color:${total > cap ? "#b14621" : "#14865e"}">${money(Math.abs(cap - total))}</strong></div></div>
 <div class="bar"><i style="width:${(spent / max) * 100}%"></i><i style="width:${(planned / max) * 100}%"></i></div><div class="row legend"><span>Spent <b>${money(spent)}</b></span><span>Planned <b>${money(planned)}</b></span><span>Free <b>${money(Math.max(0, cap - total))}</b></span></div>
 <div class="note ${total > cap ? "warn" : ""}">${total > cap ? "Short by " + money(total - cap) + ". Trim the plan or ask a friend to raise their limit." : !going.length ? "Add your friends and their spending limits to get started." : "<b>Sab included!</b> Everyone can join, even at ₹0. Costs split equally up to each friend’s limit."}</div>
 ${tab === 2 ? "" : btn("View expenses", "tab=2;render()", "outline full")}</section>`;
}
function squad() {
  return `<section>${head("The squad", "users", "pink", '<b class="count">' + going.length + "</b>" + btn("Add friend", "friend()", "push link", "plus"))}
 ${tab ? "<p>Only “Going” counts toward the budget. Tap a friend to change their limit or RSVP. ₹0 is welcome.</p>" : ""}
 ${p.people.map((x, i) => `<button class="item" onclick="friend(${i})"><span class="avatar" style="background:${["#e5d9ff", "#ffd8e8", "#ffedb6", "#baf2df", "#cfe6ff", "#ffd7c0"][i % 6]}">${esc(x.name[0].toUpperCase())}</span><b>${esc(x.name)}</b><span class="push muted" style="color:${x.status === "Going" ? "#14785a" : "#736d83"}">${x.status}</span><b style="min-width:72px;text-align:right">${x.status === "Going" ? money(x.cap) : "—"}</b>${I("pencil")}</button>`).join("") || '<p class="empty">Who’s coming? Add a friend to start.</p>'}
 <small>Amounts are spending limits, not payments.</small></section>`;
}
function owner(x) {
  return (
    name(x.who) +
    (person(x.who) && person(x.who).status !== "Going" ? " · Reassign" : "")
  );
}
function tasks() {
  return `<section>${head("To-do list", "list-checks", "green", btn("Add task", "task()", "push link", "plus"))}<small>${p.tasks.filter((x) => x.done).length} of ${p.tasks.length} done</small>${p.tasks.map((x, i) => `<div class="row item"><input type="checkbox" aria-label="Complete task" ${x.done ? "checked" : ""} onchange="p.tasks[${i}].done=this.checked;save()"><div class="${x.done ? "done" : ""}">${esc(x.name)}<small>${x.done ? name(x.who) : owner(x)}</small></div>${btn("Edit", "task(" + i + ")", "push link")}</div>`).join("") || '<p class="empty">Add food, music, rides or cleanup.</p>'}</section>`;
}
function expenses() {
  return (
    budget() +
    `<section style="margin-top:20px"><h2>Expense list</h2><p>Tap a planned item to mark it paid or update the final price.</p>${p.expenses.map((x, i) => `<button class="item" onclick="expense(${i})"><div>${esc(x.name)}<small>${x.paid ? "Paid by " + name(x.who) : "Planned · " + owner(x)}</small></div><b class="push">${money(x.cost)}</b>${I("pencil")}</button>`).join("") || '<p class="empty">No expenses yet.</p>'}</section>`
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
function settle() {
  let t = transfers(balances);
  return `<section>${head("Settle up", "scale")}<p>Only paid expenses count. Whole rupees are split equally up to each limit. A friend who cancels still gets credit for purchases.</p>
 ${spent > cap ? '<div class="note warn">Paid costs exceed limits by ' + money(spent - cap) + ". Agree on extra coverage before settling.</div>" : t.map(([a, b, v]) => '<div class="item row">' + name(a) + " pays " + name(b) + '<b class="push">' + money(v) + "</b></div>").join("") || '<div class="note">No transfers needed.</div>'}
 <h3>Breakdown</h3>${balances.map((x) => '<div class="row item">' + name(x.id) + '<span class="push">Paid ' + money(x.v + (shares[x.id] || 0)) + " · Share " + money(shares[x.id] || 0) + "</span></div>").join("")}<p class="muted">These are suggested transfers. Settle once everyone’s RSVP and final bills are confirmed.</p></section>`;
}
function modal(title, body, submit, label = "Save changes", remove) {
  F.innerHTML =
    '<div class="row"><h2>' +
    title +
    "</h2>" +
    btn("×", "D.close()", "push outline") +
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
      savedInvites() +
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
      '<label>Message for guests (optional)<textarea name="note" maxlength="180" placeholder="Bring a board game, dinner at 9…">' +
      esc(x.note || "") +
      "</textarea></label>",
    (d) => {
      if (fresh) {
        clearInvite();
        db.index =
          db.list.push({ ...d, people: [], tasks: [], expenses: [] }) - 1;
        tab = 0;
      } else Object.assign(p, d);
    },
    fresh ? "Create party" : "Save changes",
    !fresh && db.list.length > 1
      ? () => {
          db.list.splice(db.index, 1);
          db.index = 0;
          tab = 0;
        }
      : null,
  );
}
function friend(i) {
  let x = p.people[i];
  modal(
    x ? "Edit friend" : "Add friend",
    field("Name", "name", x?.name) +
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
          id: Math.max(-1, ...p.people.map((y) => y.id)) + 1,
        });
    },
    x ? "Save changes" : "Add friend",
    x
      ? () => {
          if ([...p.tasks, ...p.expenses].some((y) => y.who === x.id))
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
// Versioned, public data only. Never serialize the organiser's full party.
const storageKey = "karwalo.invites.v1";
function encodeInvite(x) {
  const raw = JSON.stringify([
    x.inviteId,
    x.name,
    x.date,
    x.time,
    x.place,
    x.note || "",
  ]);
  return (
    "#party=v1." +
    btoa(String.fromCharCode(...new TextEncoder().encode(raw)))
      .replaceAll("+", "-")
      .replaceAll("/", "_")
      .replace(/=+$/, "")
  );
}
function decodeInvite(hash) {
  if (!/^#party=v1\.[A-Za-z0-9_-]{1,2400}$/.test(hash))
    throw Error("Invalid invite");
  const raw = atob(hash.slice(10).replaceAll("-", "+").replaceAll("_", "/"));
  const values = JSON.parse(
    new TextDecoder("utf-8", { fatal: true }).decode(
      Uint8Array.from(raw, (c) => c.charCodeAt(0)),
    ),
  );
  if (
    !Array.isArray(values) ||
    values.length !== 6 ||
    !values.every((v) => typeof v === "string")
  )
    throw Error("Invalid data");
  const [inviteId, name, date, time, place, note] = values;
  if (
    !/^[a-f0-9]{32}$/.test(inviteId) ||
    !name.trim() ||
    name.length > 55 ||
    !place.trim() ||
    place.length > 55 ||
    note.length > 180 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    new Date(date + "T00:00:00Z").toISOString().slice(0, 10) !== date ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)
  )
    throw Error("Invalid fields");
  return { inviteId, name, date, time, place, note };
}
function baseURL() {
  return location.origin + location.pathname;
}
function clearInvite() {
  if (location.hash)
    history.replaceState(null, "", location.pathname + location.search);
}
function openParty(i) {
  clearInvite();
  db.index = i;
  tab = 0;
  save();
}
function invite() {
  if (!/^https?:$/.test(location.protocol)) {
    modal(
      "Publish first",
      "<p>Open the planner on your GitHub Pages website to create a link that works on other phones.</p>",
    );
    return;
  }
  if (!p.inviteId) {
    p.inviteId = Array.from(crypto.getRandomValues(new Uint8Array(16)), (v) =>
      v.toString(16).padStart(2, "0"),
    ).join("");
    save();
  }
  const hash = encodeInvite(p);
  try {
    decodeInvite(hash);
  } catch {
    modal(
      "Check party details",
      "<p>Enter a valid date, time, party name and location before sharing.</p>",
    );
    return;
  }
  const link = baseURL() + hash;
  const msg = [
    "🎉 " + p.name,
    date() + " · " + time(),
    p.place,
    "",
    "Party ka plan yahan dekho 👇",
    link,
    "",
    "Karwa Lo — ab to karwa lo.....",
  ].join("\n");
  modal(
    "Share invite",
    '<p>Anyone with this link can see the name, date, time, venue and guest message. Budgets, guest list, tasks and bills stay private.</p><label>Party link<input readonly id="partyLink" onclick="this.select()" value="' +
      esc(link) +
      '"></label>' +
      btn("Copy party link", "copyText('partyLink')", "primary full", "copy") +
      btn("Preview as guest", "previewGuest()", "outline full") +
      '<details style="margin-top:14px"><summary>WhatsApp message</summary><textarea id="msg" readonly>' +
      esc(msg) +
      "</textarea></details>" +
      btn("Share on WhatsApp", "whatsapp()", "primary full", "share-2") +
      '<p class="note">Changed the plan? Send a new link. Earlier links keep the earlier details.</p>',
  );
}
function previewGuest() {
  D.close();
  location.hash = new URL($("#partyLink").value).hash;
}
async function copyText(id) {
  const el = $("#" + id);
  try {
    await navigator.clipboard.writeText(el.value);
    $("#error").textContent = "Copied!";
  } catch {
    el.focus();
    el.select();
    $("#error").textContent = "Copy the selected link.";
  }
}
function whatsapp() {
  sendWhatsApp($("#msg").value);
}
function sendWhatsApp(msg) {
  window.open(
    "https://wa.me/?text=" + encodeURIComponent(msg),
    "_blank",
    "noopener",
  );
}
function listInvites() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return Array.isArray(data)
      ? data.filter((h) => {
          try {
            decodeInvite(h);
            return true;
          } catch {
            return false;
          }
        })
      : [];
  } catch {
    return [];
  }
}
function savedInvites() {
  const items = listInvites();
  return items.length
    ? "<h3>Saved invites</h3>" +
        items
          .map((h, i) => {
            const x = decodeInvite(h);
            return (
              '<div class="row">' +
              btn(
                esc(x.name) + " · " + x.date,
                "showSaved(" + i + ")",
                "item",
              ) +
              btn("Remove", "removeSaved(" + i + ")", "danger") +
              "</div>"
            );
          })
          .join("")
    : "";
}
function showSaved(i) {
  const h = listInvites()[i];
  if (h) {
    D.close();
    location.hash = h;
  }
}
function removeSaved(i) {
  try {
    const a = listInvites();
    a.splice(i, 1);
    localStorage.setItem(storageKey, JSON.stringify(a));
    render();
    parties();
  } catch {
    $("#error").textContent = "Unable to update saved invites.";
  }
}
function remember() {
  const hash = location.hash,
    x = decodeInvite(hash),
    items = listInvites();
  const others = items.filter((h) => decodeInvite(h).inviteId !== x.inviteId);
  if (
    others.length !== items.length &&
    !confirm("Replace the saved invitation with this version?")
  )
    return;
  try {
    localStorage.setItem(storageKey, JSON.stringify([hash, ...others]));
    render();
  } catch {
    $("#guestStatus").textContent =
      "Browser storage unavailable. Bookmark this page to keep the invite.";
  }
}
function reply() {
  const x = decodeInvite(location.hash);
  modal(
    "Reply on WhatsApp",
    "<p>Select the organiser in WhatsApp to send your reply.</p>" +
      ["I’m coming! 🎉", "Maybe, I’ll confirm soon.", "I can’t make it."]
        .map((v, i) => btn(v, "rsvp(" + i + ")", "outline full"))
        .join(""),
  );
}
function rsvp(i) {
  const x = decodeInvite(location.hash);
  sendWhatsApp(
    "Re: " +
      x.name +
      " (" +
      x.date +
      ") — " +
      ["I’m coming! 🎉", "Maybe, I’ll confirm soon.", "I can’t make it."][i],
  );
}
function guestView() {
  let x;
  try {
    x = decodeInvite(location.hash);
  } catch {
    $("main").innerHTML =
      '<section style="margin-top:24px"><h2>Incomplete or invalid invitation</h2><p>Ask the organiser for the full party link, including everything after #.</p>' +
      btn("My parties", "parties()", "outline") +
      "</section>";
    return;
  }
  const saved = listInvites().includes(location.hash);
  const day = new Date(x.date + "T12:00").toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const hour = new Date(x.date + "T" + x.time).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });
  document.title = x.name + " | Karwa Lo";
  $("main").innerHTML =
    `<div class="hero"><img src="cheers.svg" alt=""><span class="badge">You’re invited!</span><h1>${esc(x.name)}</h1><div class="row meta"><span>${I("calendar-days")}${day}</span><span>${I("clock")}${hour}</span><span>${I("map-pin")}${esc(x.place)}</span></div><div class="row actions">${btn("Reply on WhatsApp", "reply()", "primary", "share-2")}</div></div>
 <section style="margin-top:20px"><h2>Party ka plan</h2><p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(x.note || "Bas tum aa jao! ✨")}</p>
 <div id="guestStatus" role="status">${saved ? "Saved in My parties → Saved invites on this browser." : btn("Save invite", "remember()", "outline", "plus")}</div>
 <p class="muted">This invitation shows the details when shared. Check with the organiser for changes. Your reply goes through WhatsApp.</p></section>`;
}
window.addEventListener("hashchange", () => {
  D.close();
  render();
});
render();
