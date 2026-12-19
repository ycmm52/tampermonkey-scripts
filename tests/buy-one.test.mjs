// Integration tests: "buy selected only" — isolate one cart item for checkout and restore the rest.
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
    url: opts.url,
    extraHtml: opts.extraHtml,
  });
  h.window.__FAC__.G_Objs.reloadHook = () => {
    h.reloads = (h.reloads || 0) + 1;
  };
  const cart = opts.cart || CART_TWO;
  if (opts.wait !== false && cart.length) {
    await h.waitFor(() => h.document.querySelectorAll(".fac_deal").length === cart.length);
  }
  return h;
}

function pendingOf(h) {
  try {
    return JSON.parse(h.storage.get("fac_buy_pending") || "null");
  } catch (e) {
    return null;
  }
}

test("UI: Buy selected button is enabled only when exactly one cart item is checked", async (t) => {
  const h = await bootCart();
  t.after(() => h.close());

  const btn = () => h.document.querySelector('[data-act="cart-buy-selected"]');
  assert.ok(btn(), "buy button exists");
  assert.equal(btn().disabled, true);
  assert.equal(btn().textContent, "只买所选 (0)");

  h.document.querySelector('.fac_cart-cb[data-key="sub/440408"]').click();
  await h.waitFor(() => btn().disabled === false && btn().textContent === "只买所选 (1)");

  h.document.querySelector(".fac_cart-all").click();
  await h.waitFor(() => btn().disabled === true && btn().textContent === "只买所选 (2)");
});

test("isolateCartItemForBuy removes the other items, stores pending, and restores after purchase", async (t) => {
  const h = await bootCart();
  t.after(() => h.close());

  const res = await h.window.__FAC__.isolateCartItemForBuy("sub/440408");
  assert.equal(res.ok, true);
  assert.deepEqual(h.backend.cartKeys(), ["sub/440408"]);
  assert.equal(h.backend.removeCalls.length, 1);
  assert.deepEqual(h.backend.removeCalls[0], { id: "1002", country: "TW" });

  const p = pendingOf(h);
  assert.equal(p.key, "sub/440408");
  assert.equal(p.country, "TW");
  assert.deepEqual(p.restore, [{ kind: "bundle", id: 847489 }]);

  // simulate a completed purchase: the selected item disappears from the cart
  h.backend.cart = [];
  const res2 = await h.window.__FAC__.restorePendingBuy(p);
  assert.equal(res2.ok, true);
  assert.equal(res2.added, 1);
  assert.deepEqual(h.backend.cartKeys(), ["bundle/847489"]);
  assert.equal(pendingOf(h), null, "pending cleared after a verified restore");
});

test("isolateCartItemForBuy rolls back when removing another item fails", async (t) => {
  const h = await bootCart();
  t.after(() => h.close());
  h.backend.failRemove = true;

  const res = await h.window.__FAC__.isolateCartItemForBuy("sub/440408");
  assert.equal(res.ok, false);
  assert.match(res.why, /移出其余项目失败/);
  assert.deepEqual(h.backend.cartKeys().sort(), ["bundle/847489", "sub/440408"], "cart restored");
  assert.equal(pendingOf(h), null);
});

test("UI click: Buy selected confirms, isolates the checked item and goes to checkout", async (t) => {
  const h = await bootCart();
  t.after(() => h.close());

  h.document.querySelector('.fac_cart-cb[data-key="sub/440408"]').click();
  await h.waitFor(() => h.document.querySelector('[data-act="cart-buy-selected"]').disabled === false);

  h.window.__FAC__.G_Objs.navHook = (url) => {
    h.navUrl = url;
  };
  h.setSwalConfirm(true);
  h.document.querySelector('[data-act="cart-buy-selected"]').click();

  await h.waitFor(() => h.navUrl);
  assert.equal(h.navUrl, "https://checkout.steampowered.com/checkout/?accountcart=1");
  assert.deepEqual(h.backend.cartKeys(), ["sub/440408"]);
  const p = pendingOf(h);
  assert.equal(p.key, "sub/440408");
  assert.deepEqual(p.restore, [{ kind: "bundle", id: 847489 }]);
});

test("cart page load restores pending items when returning without buying", async (t) => {
  const storage = new Map();
  storage.set(
    "fac_buy_pending",
    JSON.stringify({
      key: "sub/440408",
      at: 1,
      country: "TW",
      restore: [{ kind: "bundle", id: 847489 }],
    })
  );
  const h = await bootCart({
    cart: [{ id: "1001", packageid: 440408, amount: 116300, priceFormatted: "NT$ 1,163.00" }],
    storage,
    wait: false,
  });
  t.after(() => h.close());

  await h.waitFor(() => h.backend.cartKeys().length === 2);
  assert.deepEqual(h.backend.cartKeys().sort(), ["bundle/847489", "sub/440408"]);
  assert.equal(pendingOf(h), null);
  const toast = h.document.getElementById("fac_toast");
  assert.ok(toast && toast.textContent.includes("已把其余 1 项加回购物车"));
  await h.waitFor(() => (h.reloads || 0) >= 1);
});

test("store page load restores pending items when the selected item is already gone (purchased)", async (t) => {
  const storage = new Map();
  storage.set(
    "fac_buy_pending",
    JSON.stringify({
      key: "sub/440408",
      at: 1,
      country: "TW",
      restore: [
        { kind: "bundle", id: 847489 },
        { kind: "sub", id: 555 },
      ],
    })
  );
  const backend = new FakeSteam({ catalog: makeCatalog(), cart: [] });
  const h = await boot({ backend, storage, url: "https://store.steampowered.com/" });
  t.after(() => h.close());

  await h.waitFor(() => h.backend.cartKeys().length === 2);
  assert.deepEqual(h.backend.cartKeys().sort(), ["bundle/847489", "sub/555"]);
  assert.equal(pendingOf(h), null);
  assert.equal(h.window.__FAC__.loadBuyPending(), null);
});

test("checkout page: checkoutBuyDone detects the receipt or the selected item leaving the cart", async (t) => {
  const storage = new Map();
  storage.set(
    "fac_buy_pending",
    JSON.stringify({
      key: "sub/440408",
      at: 1,
      country: "TW",
      restore: [{ kind: "bundle", id: 847489 }],
    })
  );
  const backend = new FakeSteam({
    catalog: makeCatalog(),
    cart: [{ id: "1001", packageid: 440408, amount: 116300, priceFormatted: "NT$ 1,163.00" }],
  });
  const h = await boot({
    backend,
    storage,
    url: "https://checkout.steampowered.com/checkout/?accountcart=1",
    extraHtml:
      '<div id="receipt_area" style="display:none"><h2 class="purchase_confirmation_title">Thank you for your purchase!</h2></div>',
  });
  t.after(() => h.close());
  h.window.__facBuyRedirected = true; // suppress the watcher's redirect during the test

  const pending = h.window.__FAC__.loadBuyPending();
  assert.equal(h.window.__FAC__.buyReceiptVisible(), false);
  assert.equal(await h.window.__FAC__.checkoutBuyDone(pending), false, "still in cart, no receipt yet");

  // receipt appears -> purchase done
  h.document.getElementById("receipt_area").style.display = "";
  assert.equal(h.window.__FAC__.buyReceiptVisible(), true);
  assert.equal(await h.window.__FAC__.checkoutBuyDone(pending), true);

  // or the selected item simply disappears from the cart
  h.document.getElementById("receipt_area").style.display = "none";
  h.backend.cart = [];
  assert.equal(await h.window.__FAC__.checkoutBuyDone(pending), true);
});
