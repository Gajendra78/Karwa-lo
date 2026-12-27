const base =
  process.env.PUBLIC_ORIGIN ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL
    : process.env.VERCEL_URL
      ? "https://" + process.env.VERCEL_URL
      : "http://localhost:3000");
const origin = base ? new URL(base).origin : "";
export const pages = {
  "/party-budget-calculator": [
    "Party budget calculator in rupees",
    "Split a house party bill with unequal budgets. Include a friend contributing ₹0 without putting anyone over their limit.",
    `<h2>What if one friend is short this month?</h2><p>Enter a limit for each guest, including yourself. The calculator divides the bill equally until someone reaches their limit, then splits the rest among those who still have room. Only you see these numbers.</p>
 <label>Spending limits in ₹, separated by commas<input id="limits" value="0, 300, 600, 900, 1200"></label><label>Total bill in ₹<input type="number" min="0" id="bill" value="2100"></label><output aria-live="polite" class="note"></output>
 <p>For ₹2,100, the first two friends contribute ₹0 and ₹300. Each of the remaining three pays ₹600. If the bill exceeds all limits combined, agree on a cheaper plan before booking.</p>`,
  ],
  "/whatsapp-party-invitation": [
    "WhatsApp party invitation maker",
    "Write a short Hindi, Hinglish or English invitation for a birthday, Friday night or house party. Copy the message for your group.",
    `<label>Party name<input id="event" maxlength="70" value="Friday Night Chill"></label><label>When<input id="when" maxlength="80" value="Friday, 8 PM"></label><label>Where<input id="where" maxlength="96" placeholder="Venue or meeting point"></label><label>Language<select id="language"><option>Hinglish</option><option>Hindi</option><option>English</option></select></label>
 <label>Invitation<textarea id="draft" readonly></textarea></label><button id="copy" class="primary">Copy invitation</button><small id="feedback" role="status"></small>
 <p>Only send your address to people you trust. For a live guest count and updates on a single link, create a party in the planner.</p>`,
  ],
  "/house-party-checklist": [
    "House party checklist for friends",
    "Plan food, music, rides and cleanup with a checklist you can tick off on this device.",
    `<output class="note" aria-live="polite"></output>` +
      ["Before inviting", "On the day", "Before everyone leaves"]
        .map(
          (title, i) =>
            "<h2>" +
            title +
            "</h2>" +
            [
              [
                "Confirm house rules, end time and guest limit",
                "Ask privately about budgets and dietary needs",
                "Send the RSVP link and confirm transport",
              ],
              [
                "Recheck numbers before ordering food",
                "Arrange drinking water and alcohol-free choices",
                "Assign music and check the volume with neighbours",
                "Leave money aside for late changes or rides",
              ],
              [
                "Confirm everyone has a safe ride home",
                "Share cleanup and collect forgotten belongings",
                "Check actual receipts and settle only agreed costs",
              ],
            ][i]
              .map(
                (t) =>
                  '<label class="row"><input type="checkbox">' + t + "</label>",
              )
              .join(""),
        )
        .join("") +
      '<button id="reset" class="outline">Reset checklist</button>',
  ],
};
const paths = ["/", ...Object.keys(pages)];
const links =
  '<div class="tools">' +
  Object.entries(pages)
    .map(([k, v]) => '<a href="' + k + '">' + v[0] + "</a>")
    .join("") +
  "</div>";
function tags(path, title, desc) {
  return (
    "<title>" +
    title +
    ' | Karwa Lo</title><meta name="description" content="' +
    desc +
    '"><meta property="og:title" content="' +
    title +
    ' | Karwa Lo"><meta property="og:type" content="website"><meta property="og:description" content="' +
    desc +
    '">' +
    (origin
      ? '<link rel="canonical" href="' +
        origin +
        path +
        '"><meta property="og:url" content="' +
        origin +
        path +
        '"><meta property="og:image" content="' +
        origin +
        '/logo.webp">'
      : "")
  );
}
export function servePage(path, res, index) {
  if (path === "/robots.txt") {
    res.setHeader("Content-Type", "text/plain");
    res.end(
      "User-agent: *\nAllow: /\nDisallow: /api\n" +
        (origin ? "Sitemap: " + origin + "/sitemap.xml\n" : ""),
    );
    return true;
  }
  if (path === "/sitemap.xml") {
    if (!origin) {
      res.writeHead(503);
      res.end("Set PUBLIC_ORIGIN to your HTTPS origin");
      return true;
    }
    res.setHeader("Content-Type", "application/xml");
    res.end(
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
        paths.map((x) => "<url><loc>" + origin + x + "</loc></url>").join("") +
        "</urlset>",
    );
    return true;
  }
  if (!paths.includes(path)) return false;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  if (path === "/") {
    res.end(
      index
        .toString()
        .replace(
          /<title>.*?<\/title>/,
          tags(
            "/",
            "Party planner for friends in India",
            "Plan a house party with WhatsApp RSVPs, private spending limits, shared tasks and fair bill splitting. Friends can join at ₹0.",
          ),
        )
        .replace("</main>", '</main><aside id="tools">' + links + "</aside>"),
    );
    return true;
  }
  const [title, desc, body] = pages[path];
  res.end(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${tags(path, title, desc)}<link rel="icon" href="/logo.webp"><link rel="stylesheet" href="/styles.css"><header><img src="/logo.webp" alt=""><a class="brand" href="/">Karwa Lo</a><a class="primary push" href="/">Plan a party</a></header>
 <main><section class="guide"><h1>${title}</h1><p>${desc}</p>${body}<hr><h2>Ready to invite the group?</h2><p>Save a private plan, collect replies and assign tasks. Your guests need only a link.</p><div class="row actions"><a href="/" class="primary">Start planning</a><button id="shareTool" class="outline">Share tool</button></div><small id="shared" role="status"></small></section>${links}</main><script src="/tools.js"></script></html>`);
  return true;
}
