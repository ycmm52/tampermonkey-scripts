// Unit tests for the TWD / whole-unit price fixes in the Steam Economy Enhancer Upgraded userscript.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CODE = readFileSync(
  path.resolve(HERE, "../steam-economy-enhancer-upgraded/steam-economy-enhancer-upgraded.user.js"),
  "utf8"
);

function loadCore() {
  const start = CODE.indexOf("SEE_TWD_CORE_START");
  const end = CODE.indexOf("SEE_TWD_CORE_END");
  assert.ok(start !== -1 && end !== -1 && end > start, "SEE_TWD_CORE markers must exist in the userscript");
  const startLineEnd = CODE.indexOf("\n", start);
  const block = CODE.slice(startLineEnd + 1, CODE.lastIndexOf("//", end));
  const names = [
    "seeCurrencyStep", "seeRoundFeeToStep", "seeFeeAmounts", "seeUndercutPrice",
    "seeFloorPriceToStep", "seeRoundPriceToStep", "seeDefaultPriceValue", "setWalletCurrency",
  ];
  // The block is read from this repo's own userscript (trusted local file), not from external input.
  const factory = new Function(`${block}\nreturn { ${names.join(", ")} };`);
  return factory();
}

const core = loadCore();

test("currency step map covers whole-unit currencies and leaves cent currencies alone", () => {
  for (const code of ["TWD", "JPY", "IDR", "UAH", "CLP", "COP", "KZT", "UYU"]) {
    assert.equal(core.seeCurrencyStep(code), 100, code);
  }
  assert.equal(core.seeCurrencyStep("twd"), 100);
  assert.equal(core.seeCurrencyStep("CRC"), 500);
  assert.equal(core.seeCurrencyStep("KRW"), 1000);
  assert.equal(core.seeCurrencyStep("VND"), 50000);
  for (const code of ["USD", "EUR", "GBP", "CNY", "HKD", "", null, undefined]) {
    assert.equal(core.seeCurrencyStep(code), 1, String(code));
  }
});

test("fee rounding matches Valve's TWD sell dialog numbers (NT$1 step, half-up, NT$1 minimum)", () => {
  // Ground truth from Steam's own sell dialog ("You receive" → "Buyer pays"), collected 2026-12-19.
  const valve = { 3: 5, 4: 6, 5: 7, 10: 12, 20: 23, 22: 25, 23: 26, 25: 29, 26: 30, 29: 33, 30: 35, 33: 38, 50: 58, 100: 115 };
  core.setWalletCurrency("TWD");
  for (const [seller, buyer] of Object.entries(valve)) {
    const received = Number(seller) * 100;
    const fees = core.seeFeeAmounts(received, 0.05, 0.10, 0, 100);
    assert.equal(fees.steam_fee % 100, 0, `steam fee on NT$${seller} must be whole NT$`);
    assert.equal(fees.publisher_fee % 100, 0, `publisher fee on NT$${seller} must be whole NT$`);
    assert.equal(fees.amount, Number(buyer) * 100, `NT$${seller} → buyer pays NT$${buyer}`);
  }
});

test("cent currencies keep the pre-2025 truncated fee behaviour", () => {
  core.setWalletCurrency("USD");
  const whole = core.seeFeeAmounts(100, 0.05, 0.10, 0, 1);
  assert.equal(whole.steam_fee, 5);
  assert.equal(whole.publisher_fee, 10);
  assert.equal(whole.amount, 115);
  const odd = core.seeFeeAmounts(33, 0.05, 0.10, 0, 1); // 5% = 1.65, 10% = 3.3 → truncated to 1 and 3 cents
  assert.equal(odd.steam_fee, 1);
  assert.equal(odd.publisher_fee, 3);
  assert.equal(odd.amount, 37);
});

test("quick-sell undercut uses the wallet price step and never suggests an unlistable price", () => {
  core.setWalletCurrency("TWD");
  assert.equal(core.seeUndercutPrice(700, 100, 100), 600); // NT$7 → NT$6 (not NT$6.99)
  assert.equal(core.seeUndercutPrice(300, 100, 100), null); // NT$2 would sit below the NT$3 buyer minimum
  assert.equal(core.seeUndercutPrice(400, 100, 100), 300);
  core.setWalletCurrency("USD");
  assert.equal(core.seeUndercutPrice(100, 1, 3), 99); // $1.00 → $0.99 (upstream behaviour)
  assert.equal(core.seeUndercutPrice(6, 1, 3), 5);
  assert.equal(core.seeUndercutPrice(4, 1, 3), null); // $0.03 buyer price is below Steam's $0.05 minimum
});

test("price alignment helpers keep seller and buyer prices on the wallet step", () => {
  core.setWalletCurrency("TWD");
  assert.equal(core.seeFloorPriceToStep(2522), 2500);
  assert.equal(core.seeRoundPriceToStep(2522), 2500);
  assert.equal(core.seeRoundPriceToStep(2550), 2600);
  assert.equal(core.seeFloorPriceToStep(100), 100);
  core.setWalletCurrency("USD");
  assert.equal(core.seeFloorPriceToStep(2522), 2522);
  assert.equal(core.seeRoundPriceToStep(2522), 2522);
});

test("built-in price limits scale for whole-unit wallets and stay unchanged for USD", () => {
  assert.equal(core.seeDefaultPriceValue("SETTING_MIN_NORMAL_PRICE", 0.05, 100), 5);
  assert.equal(core.seeDefaultPriceValue("SETTING_MAX_NORMAL_PRICE", 2.50, 100), 250);
  assert.equal(core.seeDefaultPriceValue("SETTING_MIN_FOIL_PRICE", 0.15, 100), 15);
  assert.equal(core.seeDefaultPriceValue("SETTING_MAX_FOIL_PRICE", 10, 100), 1000);
  assert.equal(core.seeDefaultPriceValue("SETTING_MIN_MISC_PRICE", 0.05, 100), 5);
  assert.equal(core.seeDefaultPriceValue("SETTING_MAX_MISC_PRICE", 10, 100), 1000);
  assert.equal(core.seeDefaultPriceValue("SETTING_PRICE_MIN_LIST_PRICE", 0.03, 100), 3);
  // Non-price settings are untouched.
  assert.equal(core.seeDefaultPriceValue("SETTING_PRICE_HISTORY_HOURS", 12, 100), 12);
  assert.equal(core.seeDefaultPriceValue("SETTING_PRICE_OFFSET", 0, 100), 0);
  // USD (scale 1) keeps the upstream defaults exactly.
  assert.equal(core.seeDefaultPriceValue("SETTING_MIN_NORMAL_PRICE", 0.05, 1), 0.05);
  assert.equal(core.seeDefaultPriceValue("SETTING_MAX_NORMAL_PRICE", 2.5, 1), 2.5);
});

test("patched userscript header: version bump, upstream update URLs removed, patch notice kept", () => {
  assert.match(CODE, /\/\/ @version\s+7\.10\.0\n/);
  assert.doesNotMatch(CODE, /@updateURL|@downloadURL/);
  assert.match(CODE, /@namespace\s+https:\/\/github\.com\/TinyKiecoo/);
  assert.match(CODE, /Patched 7\.10\.0/);
});
