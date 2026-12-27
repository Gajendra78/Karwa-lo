const $ = (s) => document.querySelector(s);
const output = $("output");
async function copy(text, feedback) {
  try {
    await navigator.clipboard.writeText(text);
    feedback.textContent = "Copied!";
  } catch {
    feedback.textContent = "Select and copy manually. " + text;
  }
}
$("#shareTool").onclick = async () => {
  const url = location.origin + location.pathname;
  if (navigator.share)
    try {
      await navigator.share({ title: document.title, url });
      return;
    } catch (e) {
      if (e.name === "AbortError") return;
    }
  copy(url, $("#shared"));
};
if ($("#bill")) {
  function calculate() {
    const raw = $("#limits")
        .value.split(",")
        .map((v) => v.trim()),
      bill = $("#bill").value;
    if (raw.length > 300 || [...raw, bill].some((v) => !/^\d{1,8}$/.test(v))) {
      output.textContent = "Enter whole rupees for each friend and the bill.";
      return;
    }
    let left = Number(bill),
      shares = [];
    raw
      .map((v, i) => [Number(v), i])
      .sort(([a], [b]) => a - b)
      .forEach(([cap, i], j) => {
        shares[i] = Math.min(cap, Math.floor(left / (raw.length - j)));
        left -= shares[i];
      });
    output.textContent =
      (left ? "Short by ₹" + left : "Covered") +
      " · " +
      raw.length +
      " friends\n" +
      shares.map((v, i) => "Friend " + (i + 1) + "   ₹" + v).join("\n");
  }
  document.addEventListener("input", calculate);
  calculate();
}
if ($("#draft")) {
  function draft() {
    $("#draft").value = [
      "🎉 " + $("#event").value,
      $("#when").value,
      $("#where").value,
      [
        "Aa rahe ho? Budget privately bata dena. ₹0 bhi chalega!",
        "आ रहे हो? अपना बजट अलग से बता देना। ₹0 भी चलेगा!",
        "Can you join? Message me your budget privately. ₹0 is welcome!",
      ][$("#language").selectedIndex],
      "Karwa Lo · " + location.origin,
    ]
      .filter(Boolean)
      .join("\n");
    $("#feedback").textContent = "";
  }
  document.addEventListener("input", draft);
  draft();
  $("#copy").onclick = () => {
    $("#draft").select();
    copy($("#draft").value, $("#feedback"));
  };
}
if ($("#reset")) {
  const boxes = [...document.querySelectorAll("input")],
    key = "kl-checklist-v1";
  try {
    const data = JSON.parse(localStorage.getItem(key) || "[]");
    boxes.forEach((b, i) => (b.checked = !!data[i]));
  } catch {}
  function update() {
    output.textContent =
      boxes.filter((b) => b.checked).length +
      " of " +
      boxes.length +
      " complete";
    try {
      localStorage.setItem(key, JSON.stringify(boxes.map((b) => b.checked)));
    } catch {
      output.textContent += " · Not saved";
    }
  }
  $("#reset").onclick = () => {
    boxes.forEach((b) => (b.checked = false));
    update();
  };
  document.addEventListener("change", update);
  update();
}

const channel = new URLSearchParams(location.search).get("utm_source");
if (
  ["instagram", "youtube", "whatsapp", "google", "facebook"].includes(channel)
) {
  document
    .querySelectorAll('a[href^="/"]')
    .forEach((a) => (a.search = "?utm_source=" + channel));
}
fetch("/api/karwa", {
  method: "POST",
  headers: { "x-karwa": "1", "Content-Type": "application/json" },
  body: JSON.stringify({
    op: "visit",
    channel,
    page: location.pathname.split("/")[1],
  }),
}).catch(() => {});
