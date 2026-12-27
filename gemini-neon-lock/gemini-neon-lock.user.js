// ==UserScript==
// @name         Gemini Neon Lock
// @namespace    https://github.com/ycmm52/tampermonkey-scripts
// @version      1.0.2
// @description  Always use Neon (High thinking in Chat) on gemini.google.com/app, in every interface language.
// @author       Hermes Agent
// @match        https://gemini.google.com/app*
// @run-at       document-idle
// @grant        none
// @noframes
// @license      MIT
// ==/UserScript==

(function () {
  "use strict";

  // Internal Gemini constants (stable across interface languages):
  // mode menu items carry data-mode-id, Chat/Task segments carry data-value.
  const NEON_MODE_ID = "e6fa609c3fa255c0";
  const CHAT_SEGMENT_VALUE = "0";
  const TASK_SEGMENT_VALUE = "40";
  const THINKING_ITEM_VALUE = "thinking_level";
  const HIGH_LEVEL_META = 2; // jslog BardVeMetadataKey: [modeId, levelCode, family]

  const PICKER_BUTTON_SELECTOR = 'button[data-test-id="bard-mode-menu-button"]';
  const PICKER_WRAPPER_BUTTON_SELECTOR =
    'gem-button[data-test-id="bard-mode-menu-button"] button';
  const MODE_MENU_SELECTOR = 'gem-menu[data-test-id="gem-mode-menu"]';
  const MODE_OPTION_SELECTOR = 'gem-menu-item[data-mode-id], [data-test-id^="bard-mode-option-"]';
  const SEGMENT_SELECTOR = "gem-segmented-button[data-value]";

  const TICK_MS = 800;

  const state = {
    busy: false,
    verifiedKey: "",
    failures: 0,
    nextAttemptAt: 0,
  };

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function log() {
    if (window.__GEMINI_NEON_LOCK_DEBUG__) {
      console.log("[Gemini Neon Lock]", ...arguments);
    }
  }

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    return el.getClientRects().length > 0;
  }

  function waitFor(fn, timeoutMs) {
    const started = Date.now();
    return new Promise((resolve) => {
      (function poll() {
        let value = null;
        try {
          value = fn();
        } catch (e) {
          value = null;
        }
        if (value) return resolve(value);
        if (Date.now() - started >= timeoutMs) return resolve(null);
        setTimeout(poll, 40);
      })();
    });
  }

  // jslog carries a base64 JSON metadata blob. Gemini uses it to label menu items
  // with internal IDs (mode + thinking level) independent of the UI language.
  function parseJslogMeta(el) {
    try {
      const jslog = (el && el.getAttribute("jslog")) || "";
      const m = /BardVeMetadataKey:([^;]+)/.exec(jslog);
      if (!m) return null;
      const raw = atob(decodeURIComponent(m[1]));
      const parsed = JSON.parse(decodeURIComponent(escape(raw)));
      if (!Array.isArray(parsed)) return null;
      const entries = parsed.filter((x) => x !== null && x !== undefined);
      return entries.length ? entries[entries.length - 1] : null;
    } catch (e) {
      return null;
    }
  }

  function findPickerButton() {
    const candidates = [
      document.querySelector(PICKER_BUTTON_SELECTOR),
      document.querySelector(PICKER_WRAPPER_BUTTON_SELECTOR),
    ];
    for (const el of candidates) {
      if (isVisible(el)) return el;
    }
    const all = document.querySelectorAll(
      PICKER_BUTTON_SELECTOR + ", " + PICKER_WRAPPER_BUTTON_SELECTOR
    );
    for (const el of all) {
      if (isVisible(el)) return el;
    }
    return null;
  }

  function findOpenModeMenu() {
    const menus = document.querySelectorAll(MODE_MENU_SELECTOR + ', [role="menu"]');
    for (const menu of menus) {
      if (!isVisible(menu)) continue;
      if (menu.matches(MODE_MENU_SELECTOR)) return menu;
      // Newer Base UI menu: <div role="menu"> holding
      // [data-test-id="bard-mode-option-<mode id>"] items.
      if (
        menu.querySelector(MODE_OPTION_SELECTOR) &&
        menu.querySelector('[data-test-id^="bard-mode-option-"]')
      ) {
        return menu;
      }
    }
    return null;
  }

  function pickerSnapshot(btn) {
    const aria = btn.getAttribute("aria-label") || "";
    const primary = btn.querySelector(".picker-primary-text");
    const secondary = btn.querySelector(".picker-secondary-text");
    return [
      aria,
      primary ? primary.textContent : "",
      secondary ? secondary.textContent : "",
      btn.getAttribute("jslog") || "",
    ].join("|");
  }

  function isNeonSelected(btn) {
    if (!btn) return false;
    const meta = parseJslogMeta(btn);
    if (meta === NEON_MODE_ID) return true;
    if (Array.isArray(meta) && meta.indexOf(NEON_MODE_ID) !== -1) return true;
    // "Neon" is the model's product name (not translated). Fall back to it when
    // jslog metadata is unavailable or a transient re-render clears it.
    const snap = pickerSnapshot(btn);
    return /(^|[^A-Za-z0-9])Neon([^A-Za-z0-9]|$)/.test(snap);
  }

  function currentSegmentValue() {
    const segments = document.querySelectorAll(SEGMENT_SELECTOR);
    for (const seg of segments) {
      const value = seg.getAttribute("data-value");
      if (value !== CHAT_SEGMENT_VALUE && value !== TASK_SEGMENT_VALUE) continue;
      if (seg.classList.contains("gem-segmented-button-selected")) return value;
    }
    for (const seg of segments) {
      const value = seg.getAttribute("data-value");
      if (value !== CHAT_SEGMENT_VALUE && value !== TASK_SEGMENT_VALUE) continue;
      const btn = seg.querySelector("button");
      if (btn && btn.getAttribute("aria-pressed") === "true") return value;
    }
    // Newer Base UI: two [role="tab"] buttons in a tablist, Chat first then Task.
    const tablists = document.querySelectorAll('[role="tablist"]');
    for (const tablist of tablists) {
      if (!isVisible(tablist)) continue;
      const tabs = Array.from(tablist.querySelectorAll('[role="tab"]')).filter(isVisible);
      if (tabs.length !== 2) continue;
      const selected = tabs.findIndex((tab) => tab.getAttribute("aria-selected") === "true");
      if (selected === 0) return CHAT_SEGMENT_VALUE;
      if (selected === 1) return TASK_SEGMENT_VALUE;
    }
    return null;
  }

  function stateKey(btn, segmentValue) {
    const where = location.pathname + location.search;
    return [where, segmentValue, btn ? pickerSnapshot(btn) : ""].join("\u0001");
  }

  async function openModeMenu(btn) {
    const existing = findOpenModeMenu();
    if (existing) return existing;
    btn.click();
    const menu = await waitFor(() => findOpenModeMenu(), 1800);
    if (!menu) return null;
    await waitFor(
      () => menu.querySelector("gem-menu-item, [role='menuitemradio'], [role='menuitem']"),
      1200
    );
    return menu;
  }

  async function closeModeMenu(btn) {
    if (!findOpenModeMenu()) return true;
    const current = findPickerButton() || btn;
    current.click();
    const closed = await waitFor(() => !findOpenModeMenu(), 1500);
    if (!closed && findOpenModeMenu()) {
      document.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
      );
      await waitFor(() => !findOpenModeMenu(), 500);
    }
    return !findOpenModeMenu();
  }

  // Two layouts exist in the wild:
  //  - newer: the thinking-level item expands a submenu referenced by aria-controls;
  //  - older: aria-controls is absent and the level options are rendered inline
  //    inside gem-menu-item[value="thinking_level"].
  function levelOptionsFrom(menu, thinkItem) {
    const controls = thinkItem.getAttribute("aria-controls");
    const submenu = controls ? document.getElementById(controls) : null;
    const scopes = [];
    if (submenu) scopes.push(submenu);
    if (menu) scopes.push(menu);
    for (const scope of scopes) {
      const options = Array.from(
        scope.querySelectorAll('gem-menu-item[role="menuitemradio"], [role="menuitemradio"]')
      ).filter(
        (item) =>
          !item.hasAttribute("data-mode-id") &&
          !(item.getAttribute("data-test-id") || "").startsWith("bard-mode-option-") &&
          isVisible(item)
      );
      if (options.length) return options;
    }
    return [];
  }

  function findModeOption(menu, modeId) {
    return (
      menu.querySelector('gem-menu-item[data-mode-id="' + modeId + '"]') ||
      menu.querySelector('[data-test-id="bard-mode-option-' + modeId + '"]')
    );
  }

  function findThinkingItem(menu) {
    return (
      menu.querySelector('gem-menu-item[value="' + THINKING_ITEM_VALUE + '"]') ||
      menu.querySelector('[role="menuitem"][aria-haspopup="menu"]')
    );
  }

  function isThinkingExpanded(thinkItem) {
    if (thinkItem.getAttribute("aria-expanded") === "true") return true;
    if (thinkItem.hasAttribute("data-popup-open")) return true;
    const controls = thinkItem.getAttribute("aria-controls");
    if (controls) {
      const submenu = document.getElementById(controls);
      if (submenu && isVisible(submenu)) return true;
    }
    return false;
  }

  // Picks the High option without reading localized labels: the level options
  // carry [modeId, levelCode, family] in jslog metadata; High has levelCode 2.
  // Options are ordered Low, Medium, High (then XHigh if the account has it).
  function findHighOption(options) {
    for (const item of options) {
      const meta = parseJslogMeta(item);
      if (
        Array.isArray(meta) &&
        meta.length >= 2 &&
        meta[0] === NEON_MODE_ID &&
        meta[1] === HIGH_LEVEL_META
      ) {
        return item;
      }
    }
    if (options.length >= 3) return options[2];
    return null;
  }

  async function ensureDesired(pickerBtn, segmentValue) {
    let btn = pickerBtn;

    // 1. Model must be Neon in both Chat and Task segments.
    if (!isNeonSelected(btn)) {
      const menu = await openModeMenu(btn);
      if (!menu) return false;
      const neonItem = findModeOption(menu, NEON_MODE_ID);
      if (!neonItem || neonItem.getAttribute("aria-disabled") === "true") {
        await closeModeMenu(btn);
        return false;
      }
      neonItem.click();
      await waitFor(() => !findOpenModeMenu(), 1500);
      if (findOpenModeMenu()) await closeModeMenu(btn);
      const updated = await waitFor(() => {
        const next = findPickerButton();
        return next && isNeonSelected(next) ? next : null;
      }, 4000);
      if (!updated) {
        await closeModeMenu(btn);
        return false;
      }
      btn = updated;
      await sleep(250);
    }

    // Task mode has no thinking-level control; Neon is enough there.
    if (segmentValue === TASK_SEGMENT_VALUE) return true;

    // 2. Chat mode: thinking level must be High.
    const menu = await openModeMenu(btn);
    if (!menu) return false;
    const thinkItem = findThinkingItem(menu);
    if (!thinkItem) {
      await closeModeMenu(btn);
      return false;
    }
    if (!isThinkingExpanded(thinkItem)) {
      thinkItem.click();
      const expanded = await waitFor(() => {
        if (!isThinkingExpanded(thinkItem)) return false;
        return levelOptionsFrom(menu, thinkItem).length ? true : false;
      }, 2000);
      if (!expanded) {
        await closeModeMenu(btn);
        return false;
      }
    }
    const high = findHighOption(levelOptionsFrom(menu, thinkItem));
    if (!high) {
      await closeModeMenu(btn);
      return false;
    }
    if (high.getAttribute("aria-checked") === "true") {
      await closeModeMenu(btn);
      return true;
    }
    high.click();
    const closed = await waitFor(() => !findOpenModeMenu(), 2500);
    if (!closed) {
      await closeModeMenu(btn);
      return false;
    }
    await sleep(350);
    return true;
  }

  function tick() {
    if (state.busy) return;
    if (Date.now() < state.nextAttemptAt) return;

    const btn = findPickerButton();
    if (!btn) return;
    // Do not fight a modal dialog (consent, "connect apps", etc.).
    if (document.querySelector("mat-dialog-container")) return;
    // Menu already open: the user is interacting with it; leave it alone.
    if (findOpenModeMenu()) return;

    const segment = currentSegmentValue();
    if (!segment) return;

    const key = stateKey(btn, segment);
    if (state.verifiedKey === key && isNeonSelected(btn)) return;

    state.busy = true;
    ensureDesired(btn, segment)
      .then((ok) => {
        if (ok) {
          const latestBtn = findPickerButton() || btn;
          const latestSegment = currentSegmentValue() || segment;
          state.verifiedKey = stateKey(latestBtn, latestSegment);
          state.failures = 0;
        } else {
          state.failures += 1;
          state.nextAttemptAt =
            Date.now() + Math.min(10000, 1500 * state.failures);
        }
      })
      .catch((err) => {
        log("error", err);
        state.nextAttemptAt = Date.now() + 3000;
      })
      .finally(() => {
        state.busy = false;
      });
  }

  window.__GEMINI_NEON_LOCK__ = {
    runNow() {
      state.nextAttemptAt = 0;
      tick();
    },
    getState() {
      return {
        busy: state.busy,
        verifiedKey: state.verifiedKey,
        failures: state.failures,
      };
    },
    constants: {
      NEON_MODE_ID,
      CHAT_SEGMENT_VALUE,
      TASK_SEGMENT_VALUE,
      THINKING_ITEM_VALUE,
    },
  };

  setInterval(tick, TICK_MS);
  setTimeout(tick, 0);
})();
