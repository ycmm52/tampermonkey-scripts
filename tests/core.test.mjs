// Unit tests for the pure watchlist core extracted from the userscript (no DOM needed).
import test from "node:test";
import assert from "node:assert/strict";
import { USERSCRIPT_CODE } from "./helpers/harness.mjs";

function loadCore() {
  const start = USERSCRIPT_CODE.indexOf("FAC_CORE_START");
  const end = USERSCRIPT_CODE.indexOf("FAC_CORE_END");
  assert.ok(start !== -1 && end !== -1 && end > start, "FAC_CORE markers must exist in the userscript");
  const startLineEnd = USERSCRIPT_CODE.indexOf("\n", start);
  const block = USERSCRIPT_CODE.slice(startLineEnd + 1, USERSCRIPT_CODE.lastIndexOf("/*", end));
  const names = [
    "watchKindOf", "watchKeyOf", "watchStoreUrl", "parseWatchSpec", "normalizeWatchItem",
    "normalizeWatchlist", "watchItemFromDeal", "watchItemFromSpec", "mergeWatchItems",
    "parseWatchlistText", "formatWatchlistLine", "formatWatchlistText", "watchItemDisplayName",
    "watchItemInCart", "pruneWatchItemsInCart",
  ];
  // The block is read from this repo's own userscript (trusted local file), not from external input,
  // so evaluating it in-process is intentional; no interpolation happens here.
  const factory = new Function(`${block}\nreturn { ${names.join(", ")} };`);
  return factory();
}

const core = loadCore();

test("parseWatchSpec accepts store/steamdb links, short forms and bare app ids", () => {
  assert.deepEqual(core.parseWatchSpec("https://store.steampowered.com/app/620/"), {
    kind: "app", id: 620, key: "app/620", name: "",
  });
  assert.deepEqual(core.parseWatchSpec("https://store.steampowered.com/sub/440408/?snr=1_5_9"), {
    kind: "sub", id: 440408, key: "sub/440408", name: "",
  });
  assert.deepEqual(core.parseWatchSpec("https://steamdb.info/bundle/847489/"), {
    kind: "bundle", id: 847489, key: "bundle/847489", name: "",
  });
  assert.deepEqual(core.parseWatchSpec("app/730 #Counter-Strike 2 💳 NT$ 50 🔖 50"), {
    kind: "app", id: 730, key: "app/730", name: "Counter-Strike 2",
  });
  assert.equal(core.parseWatchSpec("a/730").key, "app/730");
  assert.equal(core.parseWatchSpec("s/440408").key, "sub/440408");
  assert.equal(core.parseWatchSpec("b/847489").key, "bundle/847489");
  assert.equal(core.parseWatchSpec("730").key, "app/730");
  assert.equal(core.parseWatchSpec("  730  # note").key, "app/730");
  assert.deepEqual(core.parseWatchSpec("sub/440408 #name"), {
    kind: "sub", id: 440408, key: "sub/440408", name: "name",
  });
});

test("parseWatchSpec rejects blanks, comments and junk", () => {
  assert.equal(core.parseWatchSpec(""), null);
  assert.equal(core.parseWatchSpec("   "), null);
  assert.equal(core.parseWatchSpec("# just a comment"), null);
  assert.equal(core.parseWatchSpec("hello world"), null);
  assert.equal(core.parseWatchSpec("app/abc"), null);
  assert.equal(core.parseWatchSpec("sub/0"), null);
  assert.equal(core.parseWatchSpec(null), null);
});

test("parseWatchlistText dedupes, counts existing items and invalid lines", () => {
  const existing = [{ kind: "sub", id: 440408 }];
  const text = [
    "https://store.steampowered.com/app/730/ #CS2",
    "730",
    "sub/440408 #already there",
    "bundle/847489",
    "not a link",
    "# pure comment",
    "",
  ].join("\n");
  const res = core.parseWatchlistText(text, existing);
  assert.deepEqual(res.adds.map((x) => x.key), ["app/730", "bundle/847489"]);
  assert.equal(res.adds[0].name, "CS2");
  assert.equal(res.duplicates, 2); // bare 730 duplicate in text + existing sub/440408
  assert.equal(res.invalid, 1);
});

test("normalizeWatchlist handles legacy shapes, JSON strings and duplicates", () => {
  const legacy = [
    { packageid: 440408, displayName: "Elden Ring", addedAt: 11 },
    { bundleid: 847489, name: "Wukong", addedAt: 12 },
    { kind: "package", id: 440408, name: "Duplicate" },
    { kind: "wat", id: 1 },
    null,
    { kind: "sub", id: 0 },
  ];
  const list = core.normalizeWatchlist(legacy);
  assert.equal(list.length, 2);
  assert.equal(list[0].key, "sub/440408");
  assert.equal(list[0].name, "Elden Ring");
  assert.equal(list[0].addedAt, 11);
  assert.equal(list[1].key, "bundle/847489");

  const fromString = core.normalizeWatchlist(JSON.stringify([{ kind: "app", id: 730 }]));
  assert.equal(fromString[0].key, "app/730");
  assert.equal(fromString[0].name, "");
  assert.deepEqual(core.normalizeWatchlist("not json"), []);
  assert.deepEqual(core.normalizeWatchlist({ items: [{ kind: "app", id: 730 }] }).length, 1);
});

test("watchItemFromDeal keeps deal metadata and snapshot fields", () => {
  const deal = {
    key: "sub/440408", kind: "sub", id: 440408, packageid: 440408, bundleid: null,
    name: "艾尔登法环", storePath: "sub/440408", appid: "1245620", included: ["1245620"],
    pct: 35, endTs: 4102444800, priceCents: 116300, priceText: "NT$ 1,163.00",
    pricePrefix: "NT$ ", originalText: "NT$ 1,790.00",
    low: { lowCents: 107400, nowCents: 116300, cur: "TWD", at: 1 },
  };
  const it = core.watchItemFromDeal(deal, 1234);
  assert.equal(it.key, "sub/440408");
  assert.equal(it.name, "艾尔登法环");
  assert.equal(it.pct, 35);
  assert.equal(it.endTs, 4102444800);
  assert.equal(it.priceCents, 116300);
  assert.equal(it.addedAt, 1234);
  assert.equal(it.source, "cart");
  assert.equal(it.low.lowCents, 107400);
  assert.equal(it.appid, "1245620");
});

test("mergeWatchItems adds new keys and preserves old metadata on duplicates", () => {
  const first = [{ key: "sub/1", kind: "sub", id: 1, name: "Old Name", addedAt: 100, pct: 10, priceText: "$10" }];
  const merged = core.mergeWatchItems(first, [
    { kind: "sub", id: 1, addedAt: 999, priceText: "$5" }, // no name -> keep old name
    { kind: "bundle", id: 2, name: "New Bundle", addedAt: 500 },
  ]);
  assert.deepEqual(merged.added, ["bundle/2"]);
  assert.deepEqual(merged.duplicates, ["sub/1"]);
  assert.equal(merged.items.length, 2);
  const sub = merged.items.find((x) => x.key === "sub/1");
  assert.equal(sub.name, "Old Name");
  assert.equal(sub.addedAt, 100);
  assert.equal(sub.priceText, "$5");
  assert.equal(sub.pct, 10);
  assert.equal(merged.items.find((x) => x.key === "bundle/2").addedAt, 500);
  // inputs are not mutated
  assert.equal(first[0].priceText, "$10");
});

test("formatWatchlistText round-trips through parseWatchlistText", () => {
  const items = [
    { kind: "sub", id: 440408, name: "艾尔登法环", priceText: "NT$ 1,163.00", pct: 35 },
    { kind: "bundle", id: 847489, name: "Bundle Name" },
    { kind: "app", id: 730, name: "" },
  ];
  const text = core.formatWatchlistText(items);
  assert.equal(text.split("\n").length, 3);
  assert.match(text, /^sub\/440408 #艾尔登法环 💳 NT\$ 1,163\.00 🔖 35$/m);
  const parsed = core.parseWatchlistText(text, []);
  assert.deepEqual(parsed.adds.map((x) => x.key), ["sub/440408", "bundle/847489", "app/730"]);
  assert.equal(parsed.adds[0].name, "艾尔登法环");
  assert.equal(parsed.adds[1].name, "Bundle Name");
  assert.equal(parsed.invalid, 0);
});

test("pruneWatchItemsInCart drops entries that are in the cart and keeps the rest", () => {
  const deals = [
    { key: "sub/440408", kind: "sub", id: 440408, appid: "1245620", included: ["1245620"] },
    { key: "bundle/847489", kind: "bundle", id: 847489, appid: "2358720", included: ["2358720", "2358721"] },
  ];
  const items = [
    { kind: "sub", id: 440408, key: "sub/440408" }, // same key as a cart line
    { kind: "app", id: "1245620", key: "app/1245620" }, // app covered by sub/440408
    { kind: "app", id: 2358721, key: "app/2358721" }, // app inside bundle included_appids
    { kind: "sub", id: 999, appid: "1245620", key: "sub/999" }, // share appid but different product -> keep
    { kind: "sub", id: 555, key: "sub/555" }, // not in cart
    { kind: "app", id: 730, key: "app/730" }, // not in cart
  ];
  const res = core.pruneWatchItemsInCart(items, deals);
  assert.deepEqual(res.removed, ["sub/440408", "app/1245620", "app/2358721"]);
  assert.deepEqual(res.items.map((x) => x.key), ["sub/999", "sub/555", "app/730"]);
  assert.equal(items.length, 6, "input list is not mutated");

  // an empty cart (or missing deals) never removes anything
  assert.deepEqual(core.pruneWatchItemsInCart(items, []).removed, []);
  assert.deepEqual(core.pruneWatchItemsInCart(items).removed, []);
});
