// Integration tests: boot the real userscript in jsdom against a fake Steam backend.
import test from "node:test";
import assert from "node:assert/strict";
import { FakeSteam, boot, makeCatalog } from "./helpers/harness.mjs";

const CART_TWO = [
  { id: "1001", packageid: 440408, amount: 116300, priceFormatted: "NT$ 1,163.00" },
  { id: "1002", bundleid: 847489, amount: 100000, priceFormatted: "NT$ 1,000.00" },
];

async function bootCart(opts = {}) {
  const backend = new FakeSteam({
    catalog: makeCatalog(),
    cart: opts.cart || CART_TWO,
    loggedIn: opts.loggedIn !== false,
  });
  const h = await boot({
    backend,
    storage: opts.storage || new Map(),
    initialTab: opts.initialTab,
    rowsHtml: opts.rowsHtml || "",
  });
  h.window.__FAC__.G_Objs.reloadHook = () => { h.reloads = (h.reloads || 0) + 1; };
  if (opts.cart && opts.cart.length) {
    await h.waitFor(() => h.document.querySelectorAll(".fac_deal").length === opts.cart.length);
  } else if (opts.loggedIn !== false) {
    await h.waitFor(() => (h.document.querySelector(".fac_cart-sub") || {}).textContent);
  }
  return h;
}

function watchItems(h) {
  return JSON.parse(JSON.stringify(h.window.__FAC__.watchlist.items || []));
}

function stored(h) {
  try { return JSON.parse(h.storage.get("fac_watchlist") || "[]"); } catch (e) { return []; }
}

test("panel boots with cart/watchlist tabs and deal rows get a Watch button", async (t) => {
  const h = await bootCart();
  t.after(() => h.close());

  assert.ok(h.window.__FAC__, "test hook present");
  assert.ok(h.document.querySelector(".fac_panel"), "panel mounted");
  assert.ok(h.document.querySelector('.fac_tab[data-tab="watch"]'), "watchlist tab exists");
  assert.equal(h.document.querySelector(".fac_watch-n").textContent, "0");
  assert.equal(h.document.querySelectorAll(".fac_deal").length, 2);
  assert.equal(h.document.querySelectorAll(".fac_deal .fac_watch-inline").length, 2);
  assert.equal(h.document.querySelector(".fac_watch-empty").textContent.length > 0, true);

  const watchPane = h.document.querySelector(".fac_tabpane-watch");
  assert.equal(watchPane.hidden, true);
  h.document.querySelector('.fac_tab[data-tab="watch"]').click();
  assert.equal(watchPane.hidden, false);
  assert.equal(h.document.querySelector(".fac_tabpane-cart").hidden, true);
});

test("cart -> watchlist: removes via RemoveItemFromCart, verifies, keeps deal metadata", async (t) => {
  const h = await bootCart();
  t.after(() => h.close());

  const res = await h.window.__FAC__.moveCartToWatchlist(["sub/440408"], { reload: false });
  assert.deepEqual(res.moved, ["sub/440408"]);
  assert.deepEqual(res.failed, []);
  assert.equal(res.error, "");

  // backend state: only the bundle remains, RemoveItemFromCart used the right line item + country
  assert.deepEqual(h.backend.cartKeys(), ["bundle/847489"]);
  assert.equal(h.backend.removeCalls.length, 1);
  assert.deepEqual(h.backend.removeCalls[0], { id: "1001", country: "TW" });

  // watchlist record
  assert.equal(watchItems(h).length, 1);
  const it = watchItems(h)[0];
  assert.equal(it.key, "sub/440408");
  assert.equal(it.name, "艾尔登法环");
  assert.equal(it.pct, 35);
  assert.equal(it.priceText, "NT$ 1,163.00");
  assert.equal(it.endTs, 4102444800);
  assert.equal(it.source, "cart");
  assert.deepEqual(stored(h).map((x) => x.key), ["sub/440408"]);

  // DOM updates
  assert.equal(h.document.querySelector(".fac_watch-n").textContent, "1");
  assert.equal(h.document.querySelectorAll(".fac_watch-item").length, 1);
  assert.equal(h.document.querySelector(".fac_watch-name").textContent, "艾尔登法环");
});

test("cart -> watchlist: removal that does not stick is rolled back and reports failure", async (t) => {
  const h = await bootCart();
  t.after(() => h.close());
  h.backend.ignoreRemove = true; // returns 200 + cart body, but item stays in cart

  const res = await h.window.__FAC__.moveCartToWatchlist(["sub/440408"], { reload: false });
  assert.deepEqual(res.moved, []);
  assert.equal(res.failed.length, 1);
  assert.equal(res.failed[0].key, "sub/440408");
  assert.match(res.failed[0].why, /回读/);
  assert.equal(h.backend.cartKeys().length, 2);
  assert.equal(watchItems(h).length, 0, "rollback: watchlist must not keep an item still in cart");
  assert.deepEqual(stored(h), []);
  assert.equal(h.document.querySelector(".fac_watch-item"), null);
});

test("cart -> watchlist: HTTP failure from RemoveItemFromCart is rolled back", async (t) => {
  const h = await bootCart();
  t.after(() => h.close());
  h.backend.failRemove = true;

  const res = await h.window.__FAC__.moveCartToWatchlist(["sub/440408"], { reload: false });
  assert.deepEqual(res.moved, []);
  assert.match(res.failed[0].why, /HTTP 500/);
  assert.equal(watchItems(h).length, 0);
  assert.equal(h.backend.cartKeys().length, 2);
});

test("cart -> watchlist all: moves every cart line item and handles duplicates cleanly", async (t) => {
  const h = await bootCart();
  t.after(() => h.close());

  const res = await h.window.__FAC__.moveCartToWatchlist(null, { reload: false });
  assert.deepEqual(res.moved.sort(), ["bundle/847489", "sub/440408"]);
  assert.deepEqual(res.failed, []);
  assert.deepEqual(h.backend.cartKeys(), []);
  assert.equal(watchItems(h).length, 2);
  assert.equal(h.document.querySelector(".fac_watch-n").textContent, "2");
});

test("watchlist -> cart: batch AddItemsToCart with TW country, verified by cart read-back", async (t) => {
  const storage = new Map();
  storage.set("fac_watchlist", JSON.stringify([
    { kind: "sub", id: 440408, name: "艾尔登法环", addedAt: 1 },
    { kind: "bundle", id: 847489, name: "黑神话：悟空 套装", addedAt: 2 },
  ]));
  const h = await bootCart({ cart: [], storage, initialTab: "watch" });
  t.after(() => h.close());
  assert.equal(watchItems(h).length, 2);

  const res = await h.window.__FAC__.moveWatchlistToCart(null, { reload: false });
  assert.deepEqual(res.failed, []);
  assert.deepEqual(res.restored.sort(), ["bundle/847489", "sub/440408"]);
  assert.deepEqual(h.backend.cartKeys().sort(), ["bundle/847489", "sub/440408"]);
  assert.equal(h.backend.addCalls.length, 1);
  assert.equal(h.backend.addCalls[0].country, "TW");
  assert.deepEqual(
    h.backend.addCalls[0].items.map((x) => (x.bundleid ? `bundle/${x.bundleid}` : `sub/${x.packageid}`)).sort(),
    ["bundle/847489", "sub/440408"]
  );
  assert.equal(watchItems(h).length, 0, "restored items leave the watchlist");
  assert.deepEqual(stored(h), []);
});

test("watchlist -> cart: add that is not confirmed stays on watchlist with lastError", async (t) => {
  const storage = new Map();
  storage.set("fac_watchlist", JSON.stringify([{ kind: "sub", id: 440408, name: "艾尔登法环", addedAt: 1 }]));
  const h = await bootCart({ cart: [], storage, initialTab: "watch" });
  t.after(() => h.close());
  h.backend.ignoreAdd = true; // AddItemsToCart answers 200 but cart does not change

  const res = await h.window.__FAC__.moveWatchlistToCart(["sub/440408"], { reload: false });
  assert.deepEqual(res.restored, []);
  assert.equal(res.failed.length, 1);
  assert.match(res.failed[0].why, /加入购物车失败/);
  assert.equal(watchItems(h).length, 1, "failed item must stay on watchlist");
  assert.ok(watchItems(h)[0].lastError);
  assert.equal(h.document.querySelector(".fac_watch-err").textContent, watchItems(h)[0].lastError);
  assert.deepEqual(h.backend.cartKeys(), []);
  assert.deepEqual(stored(h).map((x) => x.key), ["sub/440408"]);
});

test("watchlist -> cart: item already in cart is just removed from the watchlist (no add call)", async (t) => {
  const h = await bootCart({
    cart: [{ id: "1001", packageid: 440408, amount: 116300, priceFormatted: "NT$ 1,163.00" }],
    initialTab: "watch",
  });
  t.after(() => h.close());
  // 直接重設清單內容 (頁面載入時的自動同步會先清掉與購物車重複的條目)
  h.window.__FAC__.setWatch([{ kind: "sub", id: 440408, name: "艾尔登法环", addedAt: 1 }]);
  assert.equal(watchItems(h).length, 1);

  const res = await h.window.__FAC__.moveWatchlistToCart(["sub/440408"], { reload: false });
  assert.deepEqual(res.restored, ["sub/440408"]);
  assert.deepEqual(res.already, ["sub/440408"]);
  assert.deepEqual(res.failed, []);
  assert.equal(h.backend.addCalls.length, 0);
  assert.equal(watchItems(h).length, 0);
  assert.deepEqual(h.backend.cartKeys(), ["sub/440408"]);
});

test("import + restore: app entry resolves to the current best package and restores", async (t) => {
  const h = await bootCart({ cart: [], initialTab: "watch" });
  t.after(() => h.close());

  const imp = await h.window.__FAC__.importWatchlistText([
    "730 #CS2",
    "https://store.steampowered.com/sub/440408",
    "not-a-link",
  ].join("\n"));
  assert.deepEqual(imp.added.sort(), ["app/730", "sub/440408"]);
  assert.equal(imp.invalid, 1);
  assert.equal(watchItems(h).length, 2);
  const app = watchItems(h).find((x) => x.key === "app/730");
  assert.equal(app.name, "Counter-Strike 2", "name filled from GetItems");
  assert.equal(app.storePath, "app/730");
  const sub = watchItems(h).find((x) => x.key === "sub/440408");
  assert.equal(sub.name, "艾尔登法环");
  assert.equal(sub.pct, 35);

  const res = await h.window.__FAC__.moveWatchlistToCart(null, { reload: false });
  assert.deepEqual(res.failed, []);
  assert.deepEqual(h.backend.cartKeys().sort(), ["sub/440408", "sub/555"]);
  assert.equal(watchItems(h).length, 0);
});

test("importWatchlistText: duplicates against existing and within input are not re-added", async (t) => {
  const storage = new Map();
  storage.set("fac_watchlist", JSON.stringify([{ kind: "sub", id: 440408, name: "艾尔登法环", addedAt: 5 }]));
  const h = await bootCart({ cart: [], storage });
  t.after(() => h.close());

  const res = await h.window.__FAC__.importWatchlistText("sub/440408\nhttps://store.steampowered.com/app/730/\n730");
  assert.deepEqual(res.added, ["app/730"]);
  assert.equal(res.duplicates, 2);
  assert.equal(watchItems(h).length, 2);
  assert.equal(watchItems(h).find((x) => x.key === "sub/440408").addedAt, 5, "existing addedAt preserved");
});

test("UI: ☆ Watch button on a deal row moves the item and switches to the watchlist tab", async (t) => {
  const h = await bootCart();
  t.after(() => h.close());

  const btn = h.document.querySelector(".fac_deal .fac_watch-inline");
  const key = btn.dataset.key;
  btn.click();
  await h.waitFor(() => watchItems(h).length === 1);

  assert.equal(watchItems(h)[0].key, key);
  assert.equal(h.document.querySelector(".fac_tab.on").dataset.tab, "watch");
  assert.equal(h.document.querySelector(".fac_tabpane-watch").hidden, false);
  assert.equal(h.reloads, 1, "page reload requested after a successful move");
  assert.ok(!h.backend.cartKeys().includes(key));
});

test("UI: cart tab only exposes 'to watchlist' actions; watch tab only exposes 'to cart' actions", async (t) => {
  const h = await bootCart();
  t.after(() => h.close());
  assert.ok(h.document.querySelector('[data-act="cart-watch-all"]'), "cart tab has all-to-watch");
  assert.ok(h.document.querySelector('[data-act="cart-watch-selected"]'), "cart tab has selected-to-watch");
  assert.equal(h.document.querySelector(".fac_tabpane-cart [data-act='all-to-cart']"), null);
  assert.equal(h.document.querySelector(".fac_tabpane-cart [data-act='all-from-cart']"), null);

  h.document.querySelector('.fac_tab[data-tab="watch"]').click();
  assert.ok(h.document.querySelector('[data-act="all-to-cart"]'), "watch tab has all-to-cart");
  assert.ok(h.document.querySelector('[data-act="watch-to-cart-selected"]'), "watch tab has selected-to-cart");
  assert.equal(h.document.querySelector(".fac_tabpane-watch [data-act='cart-watch-all']"), null);
  assert.equal(h.document.querySelector(".fac_tabpane-watch [data-act='all-from-cart']"), null);
});

test("UI: 'All cart -> Watchlist' moves everything and leaves cart empty", async (t) => {
  const h = await bootCart();
  t.after(() => h.close());
  h.document.querySelector('[data-act="cart-watch-all"]').click();
  await h.waitFor(() => watchItems(h).length === 2);
  assert.deepEqual(h.backend.cartKeys(), []);
  assert.equal(h.reloads, 1);
  assert.equal(h.document.querySelector(".fac_watch-n").textContent, "2");
});

test("UI: cart select-all + 'Watch selected' moves only selected items", async (t) => {
  const h = await bootCart();
  t.after(() => h.close());

  // select only the bundle row
  const cb = h.document.querySelector('.fac_cart-cb[data-key="bundle/847489"]');
  cb.click();
  await h.waitFor(() => h.document.querySelector('[data-act="cart-watch-selected"]').textContent.includes("(1)"));
  assert.equal(h.document.querySelector('[data-act="cart-watch-selected"]').disabled, false);

  h.document.querySelector('[data-act="cart-watch-selected"]').click();
  await h.waitFor(() => watchItems(h).length === 1);
  assert.equal(watchItems(h)[0].key, "bundle/847489");
  assert.deepEqual(h.backend.cartKeys(), ["sub/440408"], "unselected item stays in cart");
  assert.equal(h.reloads, 1);

  // select-all checkbox reflects selection state
  const h2 = await bootCart();
  t.after(() => h2.close());
  h2.document.querySelector(".fac_cart-all").click();
  await h2.waitFor(() => h2.document.querySelector('[data-act="cart-watch-selected"]').textContent.includes("(2)"));
  assert.equal(h2.document.querySelector(".fac_cart-all").checked, true);
  assert.equal(h2.document.querySelector(".fac_cart-cb").checked, true);
});

test("UI: watch select-all + 'selected -> Cart' restores only selected items", async (t) => {
  const storage = new Map();
  storage.set("fac_watchlist", JSON.stringify([
    { kind: "sub", id: 440408, name: "艾尔登法环", addedAt: 1 },
    { kind: "bundle", id: 847489, name: "黑神话：悟空 套装", addedAt: 2 },
  ]));
  const h = await bootCart({ cart: [], storage, initialTab: "watch" });
  t.after(() => h.close());

  h.document.querySelector('.fac_watch-cb[data-key="sub/440408"]').click();
  await h.waitFor(() => h.document.querySelector('[data-act="watch-to-cart-selected"]').textContent.includes("(1)"));
  h.document.querySelector('[data-act="watch-to-cart-selected"]').click();
  await h.waitFor(() => watchItems(h).length === 1);
  assert.equal(watchItems(h)[0].key, "bundle/847489", "unselected item stays on watchlist");
  assert.deepEqual(h.backend.cartKeys(), ["sub/440408"]);
  assert.equal(h.reloads, 1);

  // select-all then all-to-cart covers the rest
  const h2 = await bootCart({ cart: [], storage: new Map([["fac_watchlist", JSON.stringify([{ kind: "sub", id: 440408, name: "X", addedAt: 1 }])]]), initialTab: "watch" });
  t.after(() => h2.close());
  h2.document.querySelector(".fac_watch-all").click();
  await h2.waitFor(() => h2.document.querySelector('[data-act="watch-to-cart-selected"]').textContent.includes("(1)"));
  assert.equal(h2.document.querySelector(".fac_watch-all").checked, true);
});

test("UI: watchlist textarea import/export round trip and delete", async (t) => {
  const h = await bootCart({ cart: [], initialTab: "watch" });
  t.after(() => h.close());

  const box = h.document.querySelector(".fac_watch-text");
  box.value = "https://store.steampowered.com/app/730/ #CS2\nsub/440408";
  h.document.querySelector('.fac_watch-io [data-act="import"]').click();
  await h.waitFor(() => watchItems(h).length === 2);
  assert.deepEqual(watchItems(h).map((x) => x.key).sort(), ["app/730", "sub/440408"]);

  box.value = "";
  h.document.querySelector('.fac_watch-io [data-act="export"]').click();
  const lines = box.value.split("\n");
  assert.equal(lines.length, 2);
  assert.ok(lines.some((l) => l.startsWith("sub/440408 #")));
  assert.ok(lines.some((l) => l.startsWith("app/730 #")));

  // delete with confirmed Swal
  h.setSwalConfirm(true);
  h.document.querySelector('.fac_watch-item [data-act="item-delete"]').click();
  await h.waitFor(() => watchItems(h).length === 1);
  assert.equal(h.document.querySelectorAll(".fac_watch-item").length, 1);
});

test("UI: in-row ☆ Watch button (cart DOM row) is attached and moves the matching line item", async (t) => {
  const rowsHtml = `
    <div class="cart_row" data-row="440408">
      <div class="row_title">艾尔登法环</div>
      <a href="https://store.steampowered.com/sub/440408/">sub link</a>
      <button type="button" class="remove_btn">移除</button>
    </div>`;
  const h = await bootCart({ rowsHtml });
  t.after(() => h.close());
  await h.waitFor(() => h.document.querySelectorAll(".fac_deal").length === 2);
  await h.waitFor(() => h.document.querySelector(".cart_row .fac_marks .fac_watch-mark"));

  const mark = h.document.querySelector(".cart_row .fac_marks .fac_watch-mark");
  assert.equal(mark.dataset.key, "sub/440408");
  assert.equal(mark.textContent, "☆ 观察");
  mark.click();
  await h.waitFor(() => watchItems(h).length === 1);
  assert.equal(watchItems(h)[0].key, "sub/440408");
  assert.deepEqual(h.backend.cartKeys(), ["bundle/847489"]);
  assert.equal(h.reloads, 1);
});

test("UI: cart list order follows the visible cart row order (not API order)", async (t) => {
  const rowsHtml = `
    <div class="cart_row">
      <div class="row_title">黑神话：悟空 套装</div>
      <a href="https://store.steampowered.com/bundle/847489/">bundle link</a>
      <button type="button">移除</button>
    </div>
    <div class="cart_row">
      <div class="row_title">艾尔登法环</div>
      <a href="https://store.steampowered.com/sub/440408/">sub link</a>
      <button type="button">移除</button>
    </div>`;
  const h = await bootCart({ rowsHtml });
  t.after(() => h.close());
  await h.waitFor(() => [...h.document.querySelectorAll(".fac_deal")].map((x) => x.dataset.key).join(",") === "bundle/847489,sub/440408", { timeout: 4000 });
  assert.deepEqual(
    [...h.document.querySelectorAll(".fac_deal")].map((x) => x.dataset.key),
    ["bundle/847489", "sub/440408"],
    "DOM shows bundle first, so the panel list must show bundle first even though GetCart returned sub first"
  );
});

test("cart list price follows the actual cart line amount for bundles with owned items", async (t) => {
  const catalog = makeCatalog();
  catalog["bundle:78600"] = {
    item_type: 2,
    id: 78600,
    name: "Death's Door x Rubinite",
    store_url_path: "bundle/78600",
    included_appids: ["894020", "1845250"],
    purchase_options: [
      {
        bundleid: 78600,
        discount_pct: 50,
        formatted_final_price: "NT$ 327.00",
        formatted_original_price: "NT$ 654.00",
        final_price_in_cents: 32700,
        active_discounts: [{ discount_end_date: 4102444800 }],
      },
    ],
  };
  const backend = new FakeSteam({
    catalog,
    cart: [
      { id: "2001", bundleid: 78600, amount: 26900, priceFormatted: "NT$ 269.00" },
      { id: "2002", packageid: 440408, amount: 116300, priceFormatted: "NT$ 1,163.00" },
    ],
  });
  const h = await boot({ backend });
  t.after(() => h.close());
  await h.waitFor(() => h.document.querySelectorAll(".fac_deal").length === 2);

  const bundleRow = h.document.querySelector('.fac_deal[data-key="bundle/78600"]');
  assert.equal(bundleRow.querySelector(".fac_deal-price").textContent, "NT$ 269.00");
  assert.equal(
    bundleRow.querySelector(".fac_deal-disc"),
    null,
    "store discount % describes the full bundle, not the personalized cart price"
  );
  assert.equal(
    bundleRow.querySelector(".fac_deal-orig"),
    null,
    "store original price describes the full bundle, not the personalized cart price"
  );

  const subRow = h.document.querySelector('.fac_deal[data-key="sub/440408"]');
  assert.equal(subRow.querySelector(".fac_deal-price").textContent, "NT$ 1,163.00");
  assert.equal(subRow.querySelector(".fac_deal-disc").textContent, "-35%");
  assert.equal(subRow.querySelector(".fac_deal-orig").textContent, "NT$ 1,790.00");

  // moving the bundle to the watchlist keeps the actual cart price
  const res = await h.window.__FAC__.moveCartToWatchlist(["bundle/78600"], { reload: false });
  assert.deepEqual(res.moved, ["bundle/78600"]);
  const w = watchItems(h)[0];
  assert.equal(w.priceText, "NT$ 269.00");
  assert.equal(w.priceCents, 26900);
});

function makePersonalizedBundleCatalog() {
  const catalog = makeCatalog();
  catalog["bundle:78600"] = {
    item_type: 2,
    id: 78600,
    name: "Death's Door x Rubinite",
    store_url_path: "bundle/78600",
    included_appids: ["894020", "1845250"],
    purchase_options: [
      {
        bundleid: 78600,
        purchase_option_name: "Death's Door x Rubinite",
        final_price_in_cents: 26900,
        original_price_in_cents: 35900,
        formatted_final_price: "NT$ 269.00",
        formatted_original_price: "NT$ 359.00",
        discount_pct: 25,
        bundle_discount_pct: 10,
        price_before_bundle_discount: 39900,
        formatted_price_before_bundle_discount: "NT$ 399.00",
        combined_discount_pct: 33,
        active_discounts: [{ discount_end_date: 4102444800 }],
      },
    ],
  };
  return catalog;
}

test("cart list mirrors the cart page's personalized bundle discount and original price", async (t) => {
  const backend = new FakeSteam({
    catalog: makePersonalizedBundleCatalog(),
    cart: [{ id: "2001", bundleid: 78600, amount: 26900, priceFormatted: "NT$ 269.00" }],
  });
  const h = await boot({ backend });
  t.after(() => h.close());
  await h.waitFor(() => h.document.querySelectorAll(".fac_deal").length === 1);

  const row = h.document.querySelector('.fac_deal[data-key="bundle/78600"]');
  assert.equal(row.querySelector(".fac_deal-price").textContent, "NT$ 269.00");
  assert.equal(row.querySelector(".fac_deal-disc").textContent, "-33%");
  assert.equal(row.querySelector(".fac_deal-orig").textContent, "NT$ 399.00");
  assert.equal(
    backend.getItemsCalls.some((c) => c.via === "um"),
    true,
    "personalized same-origin /um GetItems is used"
  );
});

test("watchlist import stores the personalized bundle price from /um GetItems", async (t) => {
  const backend = new FakeSteam({ catalog: makePersonalizedBundleCatalog(), cart: [] });
  const h = await boot({ backend, storage: new Map(), initialTab: "watch" });
  t.after(() => h.close());

  const imp = await h.window.__FAC__.importWatchlistText("bundle/78600");
  assert.deepEqual(imp.added, ["bundle/78600"]);
  const w = watchItems(h)[0];
  assert.equal(w.priceText, "NT$ 269.00");
  assert.equal(w.priceCents, 26900);
  assert.equal(w.pct, 33);
  assert.equal(w.originalText, "NT$ 399.00");

  const row = h.document.querySelector(".fac_watch-item");
  assert.equal(row.querySelector(".fac_watch-price").textContent, "NT$ 269.00");
  assert.equal(row.querySelector(".fac_watch-disc").textContent, "-33%");
});

test("cart wins: a watchlist entry that is also in the cart is removed when the cart loads", async (t) => {
  const storage = new Map();
  storage.set("fac_watchlist", JSON.stringify([
    {
      kind: "bundle",
      id: 78600,
      name: "Death's Door x Rubinite",
      priceText: "NT$ 327.00",
      priceCents: 32700,
      pct: 50,
      addedAt: 1,
      source: "import",
    },
  ]));
  const backend = new FakeSteam({
    catalog: makePersonalizedBundleCatalog(),
    cart: [{ id: "2001", bundleid: 78600, amount: 26900, priceFormatted: "NT$ 269.00" }],
  });
  const h = await boot({ backend, storage, initialTab: "watch" });
  t.after(() => h.close());

  await h.waitFor(() => watchItems(h).length === 0);
  assert.deepEqual(stored(h), [], "GM storage no longer holds the duplicate");
  assert.equal(h.document.querySelector(".fac_watch-n").textContent, "0");
  assert.equal(h.document.querySelector(".fac_watch-item"), null);
  assert.ok(h.document.querySelector(".fac_watch-empty"), "empty hint is shown");
});

test("cart wins: an app watchlist entry covered by a cart package is removed on load", async (t) => {
  const storage = new Map();
  storage.set("fac_watchlist", JSON.stringify([
    { kind: "app", id: 1245620, name: "艾尔登法环", addedAt: 1 }, // inside cart sub/440408 (appid 1245620)
    { kind: "app", id: 2358721, name: "黑神话 component", addedAt: 2 }, // inside cart bundle/847489 included_appids
    { kind: "app", id: 730, name: "Counter-Strike 2", addedAt: 3 }, // not in cart
  ]));
  const h = await bootCart({ storage, initialTab: "watch" });
  t.after(() => h.close());

  await h.waitFor(() => watchItems(h).length === 1);
  assert.deepEqual(watchItems(h).map((x) => x.key), ["app/730"]);
  assert.deepEqual(stored(h).map((x) => x.key), ["app/730"]);
  assert.equal(h.document.querySelector(".fac_watch-n").textContent, "1");
  assert.equal(h.document.querySelectorAll(".fac_watch-item").length, 1);
});

test("cart wins: only overlapping entries are dropped; the rest still refresh to the /um price", async (t) => {
  const storage = new Map();
  storage.set("fac_watchlist", JSON.stringify([
    {
      kind: "bundle",
      id: 78600,
      name: "Death's Door x Rubinite",
      priceText: "NT$ 327.00",
      priceCents: 32700,
      pct: 50,
      addedAt: 1,
      source: "import",
    },
    { kind: "sub", id: 555, name: "Half-Life", addedAt: 2, source: "import" },
  ]));
  const backend = new FakeSteam({
    catalog: makePersonalizedBundleCatalog(),
    cart: [{ id: "2001", bundleid: 78600, amount: 26900, priceFormatted: "NT$ 269.00" }],
  });
  const h = await boot({ backend, storage, initialTab: "watch" });
  t.after(() => h.close());

  await h.waitFor(() => watchItems(h).length === 1 && watchItems(h)[0].priceText === "NT$ 50.00");
  const w = watchItems(h)[0];
  assert.equal(w.key, "sub/555");
  assert.equal(w.priceText, "NT$ 50.00");
  assert.equal(w.priceCents, 5000);
  assert.equal(w.pct, 50);
  assert.equal(w.originalText, "NT$ 100.00");
  assert.equal(h.document.querySelector(".fac_watch-n").textContent, "1");
  assert.deepEqual(stored(h).map((x) => x.key), ["sub/555"]);
});

test("cart wins: importing watchlist entries that are already in the cart skips them", async (t) => {
  const h = await bootCart({ initialTab: "watch" }); // cart = sub/440408 + bundle/847489
  t.after(() => h.close());

  const res = await h.window.__FAC__.importWatchlistText(
    ["sub/440408", "app/1245620", "https://store.steampowered.com/sub/555"].join("\n")
  );
  assert.deepEqual(res.added, ["sub/555"]);
  assert.equal(res.inCart, 2);
  assert.equal(res.invalid, 0);
  assert.deepEqual(watchItems(h).map((x) => x.key), ["sub/555"]);
  assert.deepEqual(stored(h).map((x) => x.key), ["sub/555"]);
  assert.equal(h.document.querySelector(".fac_watch-n").textContent, "1");
  assert.equal(h.document.querySelectorAll(".fac_watch-item").length, 1);
});

test("watchlist items not in cart refresh to the personalized /um price", async (t) => {
  const storage = new Map();
  storage.set("fac_watchlist", JSON.stringify([
    {
      kind: "bundle",
      id: 78600,
      name: "Death's Door x Rubinite",
      priceText: "NT$ 327.00",
      priceCents: 32700,
      pct: 50,
      addedAt: 1,
      source: "import",
    },
  ]));
  const backend = new FakeSteam({ catalog: makePersonalizedBundleCatalog(), cart: [] });
  const h = await boot({ backend, storage, initialTab: "watch" });
  t.after(() => h.close());

  await h.waitFor(() => watchItems(h)[0] && watchItems(h)[0].priceText === "NT$ 269.00");
  const w = watchItems(h)[0];
  assert.equal(w.priceCents, 26900);
  assert.equal(w.pct, 33);
  assert.equal(w.originalText, "NT$ 399.00");
});

test("史低 hit test uses the displayed cart price (including bundle completion price)", async (t) => {
  const backend = new FakeSteam({ catalog: makeCatalog(), cart: [] });
  const h = await boot({ backend });
  t.after(() => h.close());

  const low = { lowCents: 31600, nowCents: 0, cur: "TWD", at: 1 };
  const hit = h.window.__FAC__.dealLowText({
    priceText: "NT$ 269.00",
    priceCents: 26900,
    pricePrefix: "NT$ ",
    low,
  });
  assert.equal(hit.text, "🔥 史低");
  const miss = h.window.__FAC__.dealLowText({
    priceText: "NT$ 327.00",
    priceCents: 32700,
    pricePrefix: "NT$ ",
    low,
  });
  assert.equal(miss.text, "史低 NT$ 316.00");
});

test("not logged in: cart -> watchlist reports a clear error and changes nothing", async (t) => {
  const h = await bootCart({ cart: [], loggedIn: false });
  t.after(() => h.close());

  const res = await h.window.__FAC__.moveCartToWatchlist(["sub/440408"], { reload: false });
  assert.ok(res.error.length > 0);
  assert.match(res.error, /无法读取账号购物车/);
  assert.deepEqual(res.moved, []);
  assert.equal(watchItems(h).length, 0);
});
