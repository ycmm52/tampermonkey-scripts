// Test harness for gemini-neon-lock: a fake Gemini model-picker UI that mirrors
// the live DOM contract (data-mode-id, data-value segments, jslog metadata).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { JSDOM } from "jsdom";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const GEMINI_USERSCRIPT_PATH = path.resolve(
  HERE,
  "../../gemini-neon-lock/gemini-neon-lock.user.js"
);
export const GEMINI_USERSCRIPT_CODE = readFileSync(GEMINI_USERSCRIPT_PATH, "utf8");

export const MODE_IDS = {
  auto: "8c46e95b1a07cecc",
  helium: "56fdd199312815e2",
  neon: "e6fa609c3fa255c0",
};
const LEVEL_CODES = { low: 1, medium: 4, high: 2 };
const LEVELS = ["low", "medium", "high"];

const LOCALES = {
  en: {
    lang: "en",
    chat: "Chat",
    task: "Task",
    thinking: "Thinking level",
    levels: { low: "Low", medium: "Medium", high: "High" },
    brand: { auto: "Auto", helium: "Helium", neon: "Neon" },
    labels: { auto: "Auto", helium: "Everyday help", neon: "Deeper analysis" },
    sublabels: { auto: "Adapts to your needs", helium: "Helium", neon: "Neon" },
    picker(model, level) {
      return `Open mode picker, currently ${model}${level ? " " + level : ""}`;
    },
  },
  zhTW: {
    lang: "zh-TW",
    chat: "對話",
    task: "任務",
    thinking: "思考程度",
    levels: { low: "低", medium: "中等", high: "高" },
    brand: { auto: "自動", helium: "Helium", neon: "Neon" },
    labels: { auto: "自動", helium: "全天候貼心協助", neon: "深入分析" },
    sublabels: { auto: "根據需求調整回覆", helium: "Helium", neon: "Neon" },
    picker(model, level) {
      return `開啟模式挑選器，目前為「${model}${level ? " " + level : ""}」模式`;
    },
  },
  ar: {
    lang: "ar",
    chat: "محادثة",
    task: "مهمة",
    thinking: "مستوى التفكير",
    levels: { low: "منخفض", medium: "متوسط", high: "مرتفع" },
    brand: { auto: "تلقائي", helium: "هيليوم", neon: "نيون" },
    labels: { auto: "تلقائي", helium: "مساعدة يومية", neon: "تحليل أعمق" },
    sublabels: { auto: "يتكيف مع احتياجاتك", helium: "هيليوم", neon: "نيون" },
    picker(model, level) {
      return `فتح محدد الوضع، الحالي ${model}${level ? " " + level : ""}`;
    },
  },
};

function b64Json(value) {
  return Buffer.from(JSON.stringify(value), "utf8").toString("base64");
}

function metaLog(meta) {
  // Match Gemini's real payload shape: a fixed-length array whose last
  // non-null entry is [modeId, ...codes].
  const padded = [...Array(22).fill(null), meta];
  return `314193;track:generic_click,impression;BardVeMetadataKey:${b64Json(padded)};mutable:true`;
}

function defaultState() {
  return {
    segment: "chat",
    chat: { model: "auto", level: "low" },
    task: { model: "helium" },
  };
}

export async function bootGemini({
  locale = "en",
  initial = defaultState(),
  url = "https://gemini.google.com/app?hl=en",
  debug = false,
  layout = "modern", // "modern": aria-controls submenu; "legacy": inline level options, gem-button wrapper; "baseui": Chrome's new React/Base UI menu
  legacyExpanded = false,
} = {}) {
  const legacy = layout === "legacy";
  const baseui = layout === "baseui";
  const L = LOCALES[locale] || LOCALES.en;
  const dom = new JSDOM(
    `<!DOCTYPE html><html lang="${L.lang}"><head><title>Google Gemini</title></head><body></body></html>`,
    { url, pretendToBeVisual: true, runScripts: "outside-only" }
  );
  const { window } = dom;
  const document = window.document;

  if (!window.Element.prototype.getClientRects) throw new Error("no getClientRects");
  window.Element.prototype.getClientRects = function getClientRects() {
    return this.isConnected ? [{ width: 1, height: 1, left: 0, top: 0 }] : [];
  };
  window.TextDecoder = window.TextDecoder || TextDecoder;

  const state = JSON.parse(JSON.stringify(initial));
  let menu = null;
  let submenu = null;
  let submenuSeq = 0;
  let thinkingExpanded = legacyExpanded;
  let dialog = null;
  let openCount = 0;
  let closeCount = 0;
  const clickLog = [];
  const errors = [];
  window.addEventListener("error", (e) => errors.push(String(e.error || e.message)));

  const cur = () => state[state.segment];

  const picker = document.createElement("button");
  picker.setAttribute("type", "button");
  if (baseui) {
    picker.setAttribute("data-test-id", "bard-mode-menu-button");
    picker.setAttribute("aria-haspopup", "menu");
    picker.setAttribute("aria-expanded", "false");
    document.body.appendChild(picker);
  } else if (legacy) {
    const wrap = document.createElement("gem-button");
    wrap.setAttribute("data-test-id", "bard-mode-menu-button");
    wrap.className = "gem-button";
    wrap.appendChild(picker);
    document.body.appendChild(wrap);
  } else {
    picker.setAttribute("data-test-id", "bard-mode-menu-button");
    document.body.appendChild(picker);
  }

  const segEls = {};
  if (baseui) {
    const tablist = document.createElement("div");
    tablist.setAttribute("role", "tablist");
    for (const [value, label] of [
      ["0", L.chat],
      ["40", L.task],
    ]) {
      const b = document.createElement("button");
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", "false");
      b.setAttribute("type", "button");
      b.textContent = label;
      tablist.appendChild(b);
      segEls[value] = b;
      b.addEventListener("click", () => {
        state.segment = value === "0" ? "chat" : "task";
        closeMenu();
        render();
      });
    }
    document.body.appendChild(tablist);
  } else {
    for (const [value, label] of [
      ["0", L.chat],
      ["40", L.task],
    ]) {
      const seg = document.createElement("gem-segmented-button");
      seg.setAttribute("data-value", value);
      seg.className = "gem-segmented-button gem-segmented-button-size-small";
      const b = document.createElement("button");
      b.className = "gem-segmented-button-action";
      b.textContent = label;
      seg.appendChild(b);
      document.body.appendChild(seg);
      segEls[value] = seg;
      b.addEventListener("click", () => {
        state.segment = value === "0" ? "chat" : "task";
        closeMenu();
        render();
      });
    }
  }

  function updateSegments() {
    if (baseui) {
      for (const [value, seg] of Object.entries(segEls)) {
        const active = (value === "0" && state.segment === "chat") || (value === "40" && state.segment === "task");
        seg.setAttribute("aria-selected", String(active));
      }
      return;
    }
    for (const [value, seg] of Object.entries(segEls)) {
      const active = (value === "0" && state.segment === "chat") || (value === "40" && state.segment === "task");
      seg.classList.toggle("gem-segmented-button-selected", active);
      seg.querySelector("button").setAttribute("aria-pressed", String(active));
    }
  }

  function renderPicker() {
    const model = cur().model;
    if (baseui) {
      const levelCode = state.segment === "chat" && model === "neon" ? LEVEL_CODES[cur().level] : 1;
      picker.setAttribute("aria-label", "所選模型：" + L.brand[model]);
      picker.setAttribute("jslog", metaLog([MODE_IDS[model], levelCode]));
      picker.textContent = L.brand[model] + " keyboard_arrow_down";
      return;
    }
    const levelLabel =
      state.segment === "chat" && model === "neon" ? L.levels[cur().level] : "";
    picker.setAttribute("aria-label", L.picker(L.brand[model], levelLabel));
    picker.setAttribute("jslog", metaLog([MODE_IDS[model]]));
    picker.innerHTML =
      `<span class="picker-primary-text">${L.brand[model]}</span>` +
      `<span class="picker-secondary-text">${levelLabel}</span>`;
  }

  function render() {
    updateSegments();
    renderPicker();
  }

  function makeModeItem(m) {
    const item = document.createElement(baseui ? "div" : "gem-menu-item");
    item.setAttribute("role", "menuitemradio");
    if (!baseui) item.setAttribute("data-mode-id", MODE_IDS[m]);
    item.setAttribute("data-test-id", "bard-mode-option-" + MODE_IDS[m]);
    item.setAttribute("aria-checked", String(cur().model === m));
    item.setAttribute("jslog", metaLog([MODE_IDS[m]]));
    const label = document.createElement("span");
    label.className = "label";
    label.textContent = L.labels[m];
    const sub = document.createElement("span");
    sub.className = "sublabel";
    sub.textContent = L.sublabels[m];
    item.appendChild(label);
    item.appendChild(sub);
    item.addEventListener("click", () => {
      state[state.segment].model = m;
      clickLog.push(["model", m]);
      closeMenu();
      render();
    });
    return item;
  }

  function makeLevelOption(level) {
    const opt = document.createElement(baseui ? "div" : "gem-menu-item");
    opt.setAttribute("role", "menuitemradio");
    if (!baseui) opt.setAttribute("data-testid", "thinking-level-" + level);
    opt.setAttribute(
      "jslog",
      baseui ? metaLog([MODE_IDS.neon, LEVEL_CODES[level]]) : metaLog([MODE_IDS.neon, LEVEL_CODES[level], 3])
    );
    opt.setAttribute("aria-checked", String(state.chat.level === level));
    opt.textContent = L.levels[level];
    opt.addEventListener("click", () => {
      state.chat.level = level;
      clickLog.push(["level", level]);
      closeMenu();
      render();
    });
    return opt;
  }

  function appendLegacyLevels(item) {
    const box = document.createElement("div");
    box.className = "thinking-levels";
    for (const level of LEVELS) box.appendChild(makeLevelOption(level));
    item.appendChild(box);
  }

  function expandThinking(item) {
    if (baseui) {
      if (submenu) return;
      item.removeAttribute("aria-expanded");
      item.setAttribute("data-popup-open", "");
      submenuSeq += 1;
      const id = "base-ui-sub-" + submenuSeq;
      item.setAttribute("aria-controls", id);
      submenu = document.createElement("div");
      submenu.setAttribute("role", "menu");
      submenu.id = id;
      for (const level of LEVELS) submenu.appendChild(makeLevelOption(level));
      document.body.appendChild(submenu);
      return;
    }
    if (legacy) {
      if (thinkingExpanded) {
        thinkingExpanded = false;
        item.setAttribute("aria-expanded", "false");
        const box = item.querySelector(".thinking-levels");
        if (box) box.remove();
      } else {
        thinkingExpanded = true;
        item.setAttribute("aria-expanded", "true");
        appendLegacyLevels(item);
      }
      return;
    }
    if (item.getAttribute("aria-expanded") === "true") return;
    item.setAttribute("aria-expanded", "true");
    submenuSeq += 1;
    const id = "gem-level-sub-" + submenuSeq;
    item.setAttribute("aria-controls", id);
    submenu = document.createElement("gem-menu");
    submenu.setAttribute("role", "menu");
    submenu.id = id;
    for (const level of LEVELS) submenu.appendChild(makeLevelOption(level));
    document.body.appendChild(submenu);
  }

  function openMenu() {
    if (menu) return menu;
    openCount += 1;
    menu = document.createElement(baseui ? "div" : "gem-menu");
    if (!baseui) menu.setAttribute("data-test-id", "gem-mode-menu");
    menu.setAttribute("role", "menu");
    const models = state.segment === "chat" ? ["auto", "helium", "neon"] : ["helium", "neon"];
    for (const m of models) menu.appendChild(makeModeItem(m));
    if (state.segment === "chat") {
      const think = document.createElement(baseui ? "div" : "gem-menu-item");
      think.setAttribute("role", "menuitem");
      think.setAttribute("value", "thinking_level");
      think.textContent = L.thinking;
      if (baseui) {
        think.setAttribute("aria-haspopup", "menu");
        think.setAttribute("aria-expanded", "false");
      } else if (legacy) {
        think.setAttribute("aria-expanded", String(thinkingExpanded));
        if (thinkingExpanded) appendLegacyLevels(think);
      } else {
        think.setAttribute("aria-expanded", "false");
      }
      think.addEventListener("click", () => expandThinking(think));
      menu.appendChild(think);
    }
    document.body.appendChild(menu);
    return menu;
  }

  function closeMenu() {
    if (!menu) return;
    closeCount += 1;
    if (submenu) submenu.remove();
    submenu = null;
    menu.remove();
    menu = null;
  }

  picker.addEventListener("click", () => {
    if (menu) closeMenu();
    else openMenu();
  });

  render();
  if (debug) {
    window.__GEMINI_NEON_LOCK_DEBUG__ = true;
    window.console.log = (...args) => console.log("PAGE:", ...args);
  }
  window.eval(GEMINI_USERSCRIPT_CODE);

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function waitFor(fn, { timeout = 9000, interval = 25 } = {}) {
    const start = Date.now();
    for (;;) {
      const val = fn();
      if (val) return val;
      if (Date.now() - start > timeout) throw new Error("waitFor timed out");
      await sleep(interval);
    }
  }

  return {
    dom,
    window,
    document,
    state,
    clickLog,
    errors,
    get openCount() { return openCount; },
    get closeCount() { return closeCount; },
    get menuOpen() { return !!menu; },
    get submenuOpen() { return !!submenu; },
    picker,
    bootSegment: state.segment,
    render,
    waitFor,
    sleep,
    openMenuByUser() { openMenu(); },
    closeMenuByUser() { closeMenu(); },
    // Simulates the server resetting preferences (new chat, account state, etc.)
    resetChat(model = "auto", level = "low") {
      state.chat = { model, level };
      render();
    },
    resetTask(model = "helium") {
      state.task = { model };
      render();
    },
    toggleDialog() {
      if (dialog) {
        dialog.remove();
        dialog = null;
        return false;
      }
      dialog = document.createElement("mat-dialog-container");
      dialog.textContent = "dialog";
      document.body.appendChild(dialog);
      return true;
    },
    close() {
      try { window.close(); } catch (e) {}
    },
  };
}
