// Shared test harness: a fake Steam AccountCart/GetItems backend + a jsdom host for the userscript.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { JSDOM } from "jsdom";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const USERSCRIPT_PATH = path.resolve(HERE, "../../steam-fast-add-cart/steam-fast-add-cart.user.js");
export const USERSCRIPT_CODE = readFileSync(USERSCRIPT_PATH, "utf8");

/* ---------------- minimal protobuf helpers (wire-compatible with the script) ---------------- */
export function encodeVarint(n) {
  let v = BigInt(n);
  if (v < 0n) v = BigInt.asUintN(64, v);
  const out = [];
  do {
    let b = Number(v & 0x7fn);
    v >>= 7n;
    if (v > 0n) b |= 0x80;
    out.push(b);
  } while (v > 0n);
  return out;
}
export function pbKey(field, wire) {
  return encodeVarint(BigInt(field) * 8n + BigInt(wire));
}
export function pbUInt(field, n) {
  return [...pbKey(field, 0), ...encodeVarint(n)];
}
export function pbStr(field, s) {
  const b = [...Buffer.from(String(s == null ? "" : s), "utf8")];
  return [...pbKey(field, 2), ...encodeVarint(b.length), ...b];
}
export function pbMsg(field, bytes) {
  return [...pbKey(field, 2), ...encodeVarint(bytes.length), ...bytes];
}
export function pbDecode(buf) {
  const out = [];
  let p = 0;
  const varint = () => {
    let r = 0n;
    let shift = 0n;
    for (;;) {
      const b = buf[p++];
      if (b === undefined) throw new Error("truncated protobuf");
      r |= BigInt(b & 0x7f) << shift;
      if (!(b & 0x80)) break;
      shift += 7n;
    }
    return r;
  };
  while (p < buf.length) {
    const key = varint();
    const field = Number(key >> 3n);
    const wire = Number(key & 7n);
    if (wire === 0) out.push({ field, value: varint() });
    else if (wire === 2) {
      const len = Number(varint());
      out.push({ field, value: buf.subarray(p, p + len) });
      p += len;
    } else if (wire === 5) p += 4;
    else if (wire === 1) p += 8;
    else break;
  }
  return out;
}
const pbAll = (fields, n) => fields.filter((f) => f.field === n);
const pbFirst = (fields, n) => fields.find((f) => f.field === n);
const numOf = (fields, n) => {
  const f = pbFirst(fields, n);
  return f ? Number(f.value) : 0;
};
const strOf = (fields, n) => {
  const f = pbFirst(fields, n);
  if (!f) return "";
  return Buffer.from(f.value).toString("utf8");
};

export function encodeCartLine(li) {
  const out = [];
  out.push(...pbUInt(1, BigInt(li.id)));
  out.push(...pbUInt(2, 1));
  if (li.packageid) out.push(...pbUInt(3, li.packageid));
  if (li.bundleid) out.push(...pbUInt(4, li.bundleid));
  if (li.amount != null) {
    out.push(...pbMsg(11, [...pbUInt(1, li.amount), ...pbStr(3, li.priceFormatted || "")]));
  }
  out.push(...pbMsg(13, [...pbUInt(1, li.isGift ? 1 : 0), ...pbUInt(2, li.isPrivate ? 1 : 0)]));
  return out;
}
export function encodeCartBody(list) {
  let out = [];
  for (const li of list) out.push(...pbMsg(1, encodeCartLine(li)));
  return out;
}
export function encodeCartResponse(list) {
  return pbMsg(1, encodeCartBody(list));
}

/* ---------------- fake HTTP response ---------------- */
function response(status, body, contentType = "application/octet-stream", extraHeaders = {}) {
  const buf = body instanceof Uint8Array ? body : Uint8Array.from(body || []);
  const headers = { "content-type": contentType, ...extraHeaders };
  return {
    ok: status >= 200 && status < 300,
    status,
    redirected: false,
    url: "https://store.steampowered.com/um/mock",
    headers: { get: (k) => headers[String(k).toLowerCase()] ?? null },
    async arrayBuffer() {
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    },
    async json() {
      return JSON.parse(Buffer.from(buf).toString("utf8"));
    },
    async text() {
      return Buffer.from(buf).toString("utf8");
    },
  };
}

/* ---------------- fake Steam backend ---------------- */
export class FakeSteam {
  constructor({ catalog = {}, cart = [], loggedIn = true } = {}) {
    this.catalog = catalog;
    this.cart = (cart || []).map((x) => ({ ...x }));
    this.loggedIn = loggedIn !== false;
    this.nextId = 9000000000000000001n;
    this.addCalls = [];
    this.removeCalls = [];
    this.getItemsCalls = [];
    this.failRemove = false;
    this.ignoreRemove = false;
    this.failAdd = false;
    this.ignoreAdd = false;
    this.failGetCart = false;
  }

  cartKeys() {
    return this.cart.map((li) => (li.bundleid ? `bundle/${li.bundleid}` : `sub/${li.packageid}`));
  }

  async fetch(input, init = {}) {
    const url = String(input);
    const method = String(init.method || "GET").toUpperCase();
    if (url.includes("/um/AccountCart/GetCart/")) return this.getCartResponse();
    if (url.includes("/um/AccountCart/AddItemsToCart/")) return this.addResponse(init.body);
    if (url.includes("/um/AccountCart/RemoveItemFromCart/")) return this.removeResponse(init.body);
    if (url.includes("/um/StoreBrowse/GetItems/")) return this.storeBrowseUmResponse(url);
    if (url.includes("IStoreBrowseService/GetItems")) return this.storeItemsResponse(url);
    if (url.includes("/cart/") && !url.includes("/um/AccountCart/")) {
      return response(200, Buffer.from("<html><body></body></html>"), "text/html");
    }
    throw new Error(`Unexpected fetch: ${method} ${url}`);
  }

  getCartResponse() {
    if (!this.loggedIn || this.failGetCart) {
      return response(403, [], "application/octet-stream", { "x-eresult": "8" });
    }
    return response(200, encodeCartResponse(this.cart), "application/octet-stream", { "x-eresult": "1" });
  }

  addResponse(body) {
    const fields = pbDecode(Uint8Array.from(body || []));
    const country = strOf(fields, 1);
    const items = pbAll(fields, 2).map((f) => {
      const sub = pbDecode(f.value);
      return { packageid: numOf(sub, 1) || null, bundleid: numOf(sub, 2) || null };
    });
    this.addCalls.push({ country, items });
    if (this.failAdd) return response(500, [], "application/octet-stream", { "x-eresult": "2" });
    const ids = [];
    if (!this.ignoreAdd) {
      for (const it of items) {
        const exists = this.cart.some((li) =>
          it.bundleid ? li.bundleid === it.bundleid : li.packageid === it.packageid
        );
        if (exists) continue;
        const id = String(this.nextId++);
        this.cart.push({
          id,
          packageid: it.packageid || null,
          bundleid: it.bundleid || null,
          amount: 100000,
          priceFormatted: "NT$ 1,000.00",
        });
        ids.push(BigInt(id));
      }
    }
    const packed = [];
    for (const id of ids) packed.push(...encodeVarint(id));
    const out = [...pbMsg(1, packed), ...pbMsg(2, encodeCartBody(this.cart))];
    return response(200, out, "application/octet-stream", { "x-eresult": "1" });
  }

  removeResponse(body) {
    const fields = pbDecode(Uint8Array.from(body || []));
    const f = pbFirst(fields, 1);
    const id = f ? String(f.value) : "";
    const country = strOf(fields, 2);
    this.removeCalls.push({ id, country });
    if (this.failRemove) return response(500, [], "application/octet-stream", { "x-eresult": "2" });
    if (!this.ignoreRemove) {
      this.cart = this.cart.filter((li) => String(li.id) !== id);
    }
    return response(200, encodeCartResponse(this.cart), "application/octet-stream", { "x-eresult": "1" });
  }

  storeBrowseUmResponse(url) {
    const u = new URL(url, "https://store.steampowered.com");
    const raw = u.searchParams.get("input_protobuf_encoded") || "";
    const req = pbDecode(Uint8Array.from(Buffer.from(raw, "base64")));
    const ids = [];
    for (const f of pbAll(req, 1)) {
      const idf = pbDecode(f.value);
      const appid = numOf(idf, 1);
      const packageid = numOf(idf, 2);
      const bundleid = numOf(idf, 3);
      ids.push(appid ? { appid } : packageid ? { packageid } : bundleid ? { bundleid } : {});
    }
    this.getItemsCalls.push({ via: "um", ids });
    const body = [];
    for (const q of ids) {
      const key = q.packageid != null ? `sub:${q.packageid}` : q.bundleid != null ? `bundle:${q.bundleid}` : `app:${q.appid}`;
      const item = this.catalog[key];
      if (!item) continue;
      const it = [];
      it.push(...pbUInt(1, item.item_type || 0));
      it.push(...pbUInt(2, item.id));
      if (item.appid != null) it.push(...pbUInt(9, item.appid));
      it.push(...pbStr(6, item.name || ""));
      it.push(...pbStr(7, item.store_url_path || ""));
      for (const a of item.included_appids || []) it.push(...pbUInt(12, Number(a)));
      const optsList = item.purchase_options && item.purchase_options.length
        ? item.purchase_options
        : item.best_purchase_option
        ? [item.best_purchase_option]
        : [];
      for (const o of optsList) {
        const ob = [];
        if (o.packageid) ob.push(...pbUInt(1, o.packageid));
        if (o.bundleid) ob.push(...pbUInt(2, o.bundleid));
        if (o.purchase_option_name) ob.push(...pbStr(3, o.purchase_option_name));
        if (o.final_price_in_cents != null) ob.push(...pbUInt(5, Number(o.final_price_in_cents)));
        if (o.original_price_in_cents != null) ob.push(...pbUInt(6, Number(o.original_price_in_cents)));
        if (o.formatted_final_price) ob.push(...pbStr(8, o.formatted_final_price));
        if (o.formatted_original_price) ob.push(...pbStr(9, o.formatted_original_price));
        if (o.discount_pct != null) ob.push(...pbUInt(10, o.discount_pct));
        if (o.bundle_discount_pct != null) ob.push(...pbUInt(12, o.bundle_discount_pct));
        if (o.price_before_bundle_discount != null) ob.push(...pbUInt(14, Number(o.price_before_bundle_discount)));
        if (o.formatted_price_before_bundle_discount) ob.push(...pbStr(15, o.formatted_price_before_bundle_discount));
        for (const d of o.active_discounts || []) {
          ob.push(
            ...pbMsg(20, [
              ...pbUInt(1, Number(d.discount_amount) || 0),
              ...pbStr(2, d.discount_description || ""),
              ...pbUInt(3, Number(d.discount_end_date) || 0),
            ])
          );
        }
        if (o.combined_discount_pct != null) ob.push(...pbUInt(57, o.combined_discount_pct));
        it.push(...pbMsg(40, ob));
      }
      body.push(...pbMsg(1, it));
    }
    return response(200, body, "application/octet-stream");
  }

  storeItemsResponse(url) {
    const u = new URL(url, "https://store.steampowered.com");
    const payload = JSON.parse(u.searchParams.get("input_json") || "{}");
    this.getItemsCalls.push(payload);
    const out = [];
    for (const q of payload.ids || []) {
      let key = "";
      if (q.packageid != null) key = `sub:${q.packageid}`;
      else if (q.bundleid != null) key = `bundle:${q.bundleid}`;
      else if (q.appid != null) key = `app:${q.appid}`;
      const item = this.catalog[key];
      if (item) out.push(JSON.parse(JSON.stringify(item)));
    }
    return response(
      200,
      Buffer.from(JSON.stringify({ response: { store_items: out } }), "utf8"),
      "application/json"
    );
  }
}

/* ---------------- catalog helpers ---------------- */
const FUTURE_END = 4102444800; // 2100-01-01 UTC, stable for tests
export function makeCatalog() {
  return {
    "sub:440408": {
      item_type: 1,
      id: 440408,
      appid: 1245620,
      name: "艾尔登法环",
      store_url_path: "sub/440408",
      included_appids: ["1245620"],
      purchase_options: [
        {
          packageid: 440408,
          discount_pct: 35,
          formatted_final_price: "NT$ 1,163.00",
          formatted_original_price: "NT$ 1,790.00",
          final_price_in_cents: 116300,
          active_discounts: [{ discount_end_date: FUTURE_END }],
        },
      ],
    },
    "bundle:847489": {
      item_type: 2,
      id: 847489,
      name: "黑神话：悟空 套装",
      store_url_path: "bundle/847489",
      included_appids: ["2358720", "2358721"],
      purchase_options: [
        {
          bundleid: 847489,
          discount_pct: 20,
          formatted_final_price: "NT$ 1,000.00",
          formatted_original_price: "NT$ 1,250.00",
          final_price_in_cents: 100000,
          active_discounts: [],
        },
      ],
    },
    "sub:555": {
      item_type: 1,
      id: 555,
      name: "Half-Life",
      store_url_path: "sub/555",
      included_appids: ["70"],
      purchase_options: [
        {
          packageid: 555,
          discount_pct: 50,
          formatted_final_price: "NT$ 50.00",
          formatted_original_price: "NT$ 100.00",
          final_price_in_cents: 5000,
          active_discounts: [{ discount_end_date: FUTURE_END }],
        },
      ],
    },
    "app:730": {
      item_type: 0,
      id: 730,
      appid: 730,
      name: "Counter-Strike 2",
      store_url_path: "app/730",
      included_appids: ["730"],
      best_purchase_option: {
        packageid: 555,
        discount_pct: 50,
        formatted_final_price: "NT$ 50.00",
        formatted_original_price: "NT$ 100.00",
        final_price_in_cents: 5000,
        active_discounts: [{ discount_end_date: FUTURE_END }],
      },
      purchase_options: [],
    },
  };
}

/* ---------------- jsdom host ---------------- */
export async function boot({
  backend,
  storage = new Map(),
  htmlLang = "zh-CN",
  initialTab = "cart",
  rowsHtml = "",
  url = "https://store.steampowered.com/cart/",
  extraHtml = "",
} = {}) {
  const html = `<!DOCTYPE html><html lang="${htmlLang}"><head><title>Steam Cart</title></head><body>
    <div id="header_wallet_ctn"></div>
    <section>
      <div></div>
      <div>
        <div class="CartOuterPanel">
          <div class="Panel"><div class="cart-content">CART</div>${rowsHtml}</div>
        </div>
      </div>
    </section>${extraHtml}
  </body></html>`;
  const dom = new JSDOM(html, {
    url,
    pretendToBeVisual: true,
    runScripts: "outside-only",
  });
  const { window } = dom;
  const document = window.document;

  // Cookies the script reads for country/language
  document.cookie = "steamCountry=TW%7Cschinese";
  document.cookie = "Steam_Language=schinese";

  const swalCalls = [];
  let swalConfirm = false;
  const swal = {
    fire(opts) {
      swalCalls.push(opts);
      const confirmed = swalConfirm === true;
      return Promise.resolve({ isConfirmed: confirmed, isDenied: false, isDismissed: !confirmed });
    },
    close() {},
  };

  if (!storage.has("fac_watch_tab")) storage.set("fac_watch_tab", initialTab);

  window.GM_getValue = (k, d) => (storage.has(k) ? storage.get(k) : d);
  window.GM_setValue = (k, v) => { storage.set(k, v); };
  window.GM_registerMenuCommand = () => {};
  window.GM_addStyle = () => {};
  window.GM_setClipboard = (t) => { window.__clipboard = t; };
  window.GM_info = { script: { version: "5.3-test" } };
  window.GM_xmlhttpRequest = (opts) => { if (opts && opts.onerror) opts.onerror(new Error("offline")); };
  window.unsafeWindow = window;
  window.Swal = swal;
  window.TextEncoder = TextEncoder;
  window.TextDecoder = TextDecoder;
  window.fetch = (input, init) => backend.fetch(input, init);
  window.Element.prototype.getClientRects = function getClientRects() {
    return [{ width: 1, height: 1, left: 0, top: 0, right: 1, bottom: 1, x: 0, y: 0 }];
  };

  window.eval(USERSCRIPT_CODE);

  // Normalize cross-realm results (jsdom arrays/objects have a different prototype than Node's).
  const fac = window.__FAC__;
  if (fac) {
    const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
    for (const name of ["moveCartToWatchlist", "moveWatchlistToCart", "importWatchlistText"]) {
      const orig = fac[name];
      fac[name] = async (...args) => clone(await orig.apply(fac, args));
    }
  }

  const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));
  async function waitFor(fn, { timeout = 1500, interval = 10 } = {}) {
    const start = Date.now();
    for (;;) {
      const val = fn();
      if (val) return val;
      if (Date.now() - start > timeout) throw new Error("waitFor timed out");
      await tick(interval);
    }
  }

  return {
    dom,
    window,
    document,
    storage,
    backend,
    swalCalls,
    tick,
    waitFor,
    setSwalConfirm(v) { swalConfirm = v === true; },
    close() { try { window.close(); } catch (e) {} },
  };
}

export function watcher(watchState) {
  return (watchState && watchState.items) || [];
}
