export const sources = {
  Odisha: "https://osbcl.co.in/HTTP_PUBLIC/MRPList.aspx",
  Kerala:
    "https://bevco.in/wp-content/uploads/REPORTS/2026/12/PRICE%20LIST/PRICE-LIST___16-12-2026_Price-List-of-IMFLBEERWINE-for-Warehouses-and-FL-1-Shops-With-effect-from-11-05-2026-Tender-2026-27-Quoted-Items.pdf",
  "Tamil Nadu": "https://api.reclaimchennai.city/docs/",
};
export const categories = [
  "Whisky",
  "Rum",
  "Vodka",
  "Brandy",
  "Gin",
  "Beer",
  "Wine",
  "Other",
];
const sample = {
  Odisha: [
    [1, "BIO Reserve Whisky", 180, 360],
    [2, "BIO Reserve Whisky", 750, 1410],
    [5, "BIO Rum", 750, 1010],
    [8, "BIO Whisky", 750, 1120],
    [11, "Ensign BIO Brandy", 750, 850],
    [13, "Aodh Irish Whisky", 750, 3260],
    [15, "Rangeela Vodka", 750, 2140],
    [120, "Scottish Leader Blended Scotch Whisky", 750, 2130],
    [121, "Stoli Salted Caramel Vodka", 700, 2610],
    [122, "Stoli Original Vodka", 750, 2520],
    [502, "Old Monk The Legend Rum", 750, 1000],
    [504, "Old Monk White Rum", 180, 200],
    [506, "Old Monk Premium Rum", 180, 190],
    [507, "Old Monk Premium Rum", 375, 370],
    [508, "Old Monk Premium Rum", 750, 730],
    [511, "Bulldog London Dry Gin", 750, 2600],
    [513, "SKYY Vodka", 750, 1870],
    [655, "Absolut Citron Vodka", 750, 2070],
    [656, "Absolut Vodka", 200, 530],
    [657, "Absolut Vodka", 750, 1900],
  ],
  Kerala: [
    [1511, "Royal Stag Double Dark Peaty Whisky", 750, 1520],
    [1512, "Royal Stag Deluxe Whisky", 750, 1420],
    [560, "Old Monk Supreme XXX Rum", 750, 1620],
    [563, "Old Monk Amber Rum", 750, 2000],
    [565, "Old Monk Coffee XO Rum", 750, 2000],
    [567, "Old Monk Lemon Deluxe Rum", 750, 1200],
    [568, "Old Monk Lemon Deluxe Rum", 375, 620],
    [570, "Old Monk White Classic Rum", 750, 1200],
    [573, "Old Monk Spiced XO Rum", 750, 2000],
    [581, "Old Monk Original White Rum", 750, 1550],
    [2746, "Magic Moments Remix Orange Vodka", 750, 1300],
    [2761, "Magic Moments Verve Vodka", 750, 1420],
    [2762, "Magic Moments Verve Vodka", 375, 720],
  ],
};
export const dated = Object.entries(sample).flatMap(([state, items]) =>
  items.map(([id, name, ml, price]) => ({
    id: state + "26-" + id,
    state,
    name,
    ml,
    price,
    type: categories.find((c) => name.includes(c)),
    source:
      state === "Odisha"
        ? "OSBCL 2026–27 · checked 27 Dec 2026"
        : "BEVCO · 16 Dec 2026",
  })),
);
export async function tamil(type, request = fetch) {
  const out = new Map();
  for (let offset = 0; offset < 5000; offset += 500) {
    const res = await request(
      "https://api.reclaim.city/tasmac/v1/products?category=" +
        type.toUpperCase() +
        "&limit=500&offset=" +
        offset,
      { signal: AbortSignal.timeout(4000) },
    );
    if (!res.ok) throw Error("Feed unavailable");
    const { total, products } = await res.json();
    if (!Array.isArray(products) || !Number.isInteger(total))
      throw Error("Unexpected data");
    for (const x of products) {
      const { sku_id: id, volume_ml: ml, mrp_rupees: price, name } = x;
      if (
        x.category === type.toUpperCase() &&
        Number.isSafeInteger(id) &&
        Number.isInteger(ml) &&
        ml > 0 &&
        Number.isInteger(price) &&
        price > 0 &&
        typeof name === "string" &&
        name.trim()
      )
        out.set(id, {
          id: "tn-" + id,
          state: "Tamil Nadu",
          name,
          ml,
          price,
          type,
          source: "Reclaim Chennai · TASMAC",
        });
    }
    if (offset + products.length >= total) return [...out.values()];
    if (products.length !== 500) throw Error("Incomplete page");
  }
  throw Error("Feed too large");
}
export function catalogue(q, check, token) {
  const pending = new Map(),
    failed = new Map();
  return async function lookup(user, d) {
    check(d.adult === true, "Confirm eligibility first.", 403);
    const { state, type } = d;
    check(
      typeof state === "string" &&
        /^[A-Za-z &]{2,55}$/.test(state) &&
        categories.includes(type),
      "Select region and category",
    );
    let items = dated.filter((x) => x.state === state && x.type === type),
      notice = "";
    if (state === "Tamil Nadu") {
      const read = () => q("SELECT * FROM bottle_cache WHERE type=?").get(type);
      let cache = await read();
      if (!cache || Date.now() - cache.ts > 21600000) {
        if (!(failed.get(type) > Date.now())) {
          if (!pending.has(type))
            pending.set(
              type,
              tamil(type)
                .then(async (rows) => {
                  if (!rows.length) throw Error("No valid items");
                  await q(
                    "INSERT OR REPLACE INTO bottle_cache VALUES(?,?,?)",
                  ).run(type, Date.now(), JSON.stringify(rows));
                })
                .catch(() => failed.set(type, Date.now() + 60000))
                .finally(() => pending.delete(type)),
            );
          await pending.get(type);
          cache = await read();
        }
        if (failed.get(type) > Date.now())
          notice =
            "Feed unavailable. " +
            (cache
              ? "Showing the last saved list."
              : "Enter your own quote below.");
      }
      if (cache)
        items = JSON.parse(cache.items).map((x) => ({
          ...x,
          source:
            x.source +
            " · fetched " +
            new Date(cache.ts).toISOString().slice(0, 10),
        }));
    }
    if (d.op === "quote") {
      check(
        typeof d.name === "string" &&
          d.name.trim() &&
          d.name.length <= 42 &&
          Number.isInteger(d.ml) &&
          d.ml >= 1 &&
          d.ml <= 10000 &&
          Number.isInteger(d.price) &&
          d.price >= 1 &&
          d.price <= 10000000,
        "Check name, size and price.",
      );
      check(
        (
          await q("SELECT count(*) AS n FROM bottle_quotes WHERE owner=?").get(
            user,
          )
        ).n < 500,
        "Remove an old quote first.",
      );
      await q("INSERT INTO bottle_quotes VALUES(?,?,?,?,?,?,?,?)").run(
        token(),
        user,
        state,
        type,
        d.name.trim(),
        d.ml,
        d.price,
        "Your quote · " + new Date().toISOString().slice(0, 10),
      );
    }
    if (d.op === "dropQuote")
      await q("DELETE FROM bottle_quotes WHERE owner=? AND id=?").run(
        user,
        String(d.id),
      );
    if (d.op === "rate") {
      check(
        items.some((x) => x.id === d.id) &&
          Number.isInteger(d.score) &&
          d.score >= 1 &&
          d.score <= 5,
        "Choose a listed product and a score from 1 to 5.",
      );
      await q("INSERT OR REPLACE INTO bottle_votes VALUES(?,?,?)").run(
        d.id,
        user,
        d.score,
      );
    }
    const votes = new Map(
      (
        await q(
          "SELECT sku,avg(score) AS rating,count(*) AS votes,max(case when owner=? then score end) AS mine FROM bottle_votes GROUP BY sku",
        ).all(user)
      ).map((v) => [v.sku, v]),
    );
    const own = await q(
      "SELECT id,name,ml,price,type,state,source FROM bottle_quotes WHERE owner=? AND state=? AND type=?",
    ).all(user, state, type);
    return {
      notice,
      url: sources[state] || null,
      items: [
        ...own.map((x) => ({ ...x, own: true })),
        ...items.map((x) => ({ ...x, ...votes.get(x.id) })),
      ],
    };
  };
}
