// Integration tests: boot the real gemini-neon-lock userscript in jsdom against a
// fake Gemini model picker that mirrors the live app's DOM contract.
import test from "node:test";
import assert from "node:assert/strict";
import { bootGemini, MODE_IDS } from "./helpers/gemini-harness.mjs";

const desiredChat = (h) => h.state.chat.model === "neon" && h.state.chat.level === "high";
const desiredTask = (h) => h.state.task.model === "neon";

test("Chat: Auto/Low is switched to Neon/High and the menu is closed", async (t) => {
  const h = await bootGemini();
  t.after(() => h.close());

  await h.waitFor(() => desiredChat(h));
  assert.equal(h.menuOpen, false);
  assert.equal(h.submenuOpen, false);
  assert.equal(h.picker.querySelector(".picker-primary-text").textContent, "Neon");
  assert.equal(h.picker.querySelector(".picker-secondary-text").textContent, "High");
  assert.deepEqual(h.clickLog, [
    ["model", "neon"],
    ["level", "high"],
  ]);
  assert.deepEqual(h.errors, []);
});

test("Task: Helium is switched to Neon, thinking level in Chat is left alone", async (t) => {
  const h = await bootGemini({
    initial: {
      segment: "task",
      chat: { model: "auto", level: "medium" },
      task: { model: "helium" },
    },
  });
  t.after(() => h.close());

  await h.waitFor(() => desiredTask(h));
  assert.equal(h.state.chat.level, "medium");
  assert.equal(h.state.chat.model, "auto");
  assert.equal(h.clickLog.filter(([kind]) => kind === "level").length, 0);
  assert.deepEqual(h.clickLog, [["model", "neon"]]);
  assert.equal(h.menuOpen, false);
  assert.deepEqual(h.errors, []);
});

test("Already Neon/High: one verification pass, then no repeated menu churn", async (t) => {
  const h = await bootGemini({
    initial: {
      segment: "chat",
      chat: { model: "neon", level: "high" },
      task: { model: "neon" },
    },
  });
  t.after(() => h.close());

  await h.waitFor(() => h.openCount >= 1);
  await h.sleep(2300);
  assert.equal(h.clickLog.length, 0, "must not click anything when already correct");
  assert.equal(h.openCount, 1, "menu must not reopen on every tick");
  assert.equal(h.menuOpen, false);
  assert.equal(h.state.chat.model, "neon");
  assert.equal(h.state.chat.level, "high");
  assert.deepEqual(h.errors, []);
});

test("UI language does not matter: zh-TW and Arabic labels still get Neon/High", async (t) => {
  for (const [locale, initialModel, initialLevel] of [
    ["zhTW", "auto", "low"],
    ["ar", "helium", "medium"],
  ]) {
    const h = await bootGemini({
      locale,
      initial: {
        segment: "chat",
        chat: { model: initialModel, level: initialLevel },
        task: { model: "helium" },
      },
    });
    t.after(() => h.close());
    await h.waitFor(() => desiredChat(h), { timeout: 9000 });
    assert.equal(h.state.chat.model, "neon");
    assert.equal(h.state.chat.level, "high");
    assert.equal(h.menuOpen, false);
    assert.deepEqual(h.errors, []);
  }
});

test("New-chat state (URL change + reset) is re-enforced", async (t) => {
  const h = await bootGemini();
  t.after(() => h.close());
  await h.waitFor(() => desiredChat(h));
  const clicksBefore = h.clickLog.length;

  h.window.history.pushState({}, "", "/app/4c4b734d5a7c8497?hl=en");
  h.resetChat("auto", "low");

  await h.waitFor(
    () => desiredChat(h) && h.clickLog.length > clicksBefore
  );
  assert.equal(h.state.chat.model, "neon");
  assert.equal(h.state.chat.level, "high");
  assert.equal(h.menuOpen, false);
  assert.deepEqual(h.errors, []);
});

test("Switching between 對話 and 任務 enforces each segment's model", async (t) => {
  const h = await bootGemini({
    initial: {
      segment: "chat",
      chat: { model: "auto", level: "low" },
      task: { model: "helium" },
    },
  });
  t.after(() => h.close());
  await h.waitFor(() => desiredChat(h));

  // Click the Task segment like a user would.
  h.document
    .querySelector('gem-segmented-button[data-value="40"] button')
    .click();
  await h.waitFor(() => desiredTask(h));

  // And back to Chat: still Neon + High.
  h.document
    .querySelector('gem-segmented-button[data-value="0"] button')
    .click();
  await h.waitFor(() => desiredChat(h));
  assert.equal(h.state.chat.level, "high");
  assert.deepEqual(h.errors, []);
});

test("A user-opened menu is left alone while open; a user model change is reverted", async (t) => {
  const h = await bootGemini({
    initial: {
      segment: "chat",
      chat: { model: "neon", level: "high" },
      task: { model: "neon" },
    },
  });
  t.after(() => h.close());
  await h.waitFor(() => h.openCount >= 1);

  h.openMenuByUser();
  const openCountWhileUserMenu = h.openCount;
  await h.sleep(1500);
  assert.equal(h.menuOpen, true, "script must not close or toggle a user-open menu");
  assert.equal(h.openCount, openCountWhileUserMenu);

  // User picks Helium from the open menu.
  h.document
    .querySelector(`gem-menu-item[data-mode-id="${MODE_IDS.helium}"]`)
    .click();
  assert.equal(h.state.chat.model, "helium");
  assert.equal(h.menuOpen, false);

  await h.waitFor(() => desiredChat(h));
  assert.equal(h.state.chat.model, "neon");
  assert.equal(h.state.chat.level, "high");
  assert.equal(h.menuOpen, false);
  assert.deepEqual(h.errors, []);
});

test("Legacy layout: gem-button wrapper and inline thinking options are enforced", async (t) => {
  const h = await bootGemini({
    layout: "legacy",
    initial: {
      segment: "chat",
      chat: { model: "auto", level: "low" },
      task: { model: "helium" },
    },
  });
  t.after(() => h.close());

  await h.waitFor(() => desiredChat(h));
  assert.equal(h.menuOpen, false);
  assert.equal(h.picker.querySelector(".picker-primary-text").textContent, "Neon");
  assert.deepEqual(h.clickLog, [
    ["model", "neon"],
    ["level", "high"],
  ]);
  assert.deepEqual(h.errors, []);
});

test("Legacy layout: already-expanded thinking menu (no aria-controls) is handled", async (t) => {
  const h = await bootGemini({
    layout: "legacy",
    legacyExpanded: true,
    initial: {
      segment: "chat",
      chat: { model: "neon", level: "low" },
      task: { model: "neon" },
    },
  });
  t.after(() => h.close());

  await h.waitFor(() => desiredChat(h));
  assert.deepEqual(h.clickLog, [["level", "high"]]);
  assert.equal(h.menuOpen, false);
  assert.deepEqual(h.errors, []);
});

test("Base UI layout: tablist order and role=menu options get Neon/High (Arabic labels)", async (t) => {
  const h = await bootGemini({
    layout: "baseui",
    locale: "ar",
    initial: {
      segment: "chat",
      chat: { model: "auto", level: "low" },
      task: { model: "helium" },
    },
  });
  t.after(() => h.close());

  await h.waitFor(() => desiredChat(h));
  assert.deepEqual(h.clickLog, [
    ["model", "neon"],
    ["level", "high"],
  ]);
  assert.equal(h.menuOpen, false);
  assert.deepEqual(h.errors, []);
});

test("Base UI layout: Task Helium -> Neon and back to Chat keeps Neon/High", async (t) => {
  const h = await bootGemini({
    layout: "baseui",
    initial: {
      segment: "task",
      chat: { model: "neon", level: "high" },
      task: { model: "helium" },
    },
  });
  t.after(() => h.close());

  await h.waitFor(
    () =>
      desiredTask(h) &&
      h.window.__GEMINI_NEON_LOCK__.getState().verifiedKey.includes("\u000140\u0001")
  );
  assert.equal(h.state.chat.level, "high");
  assert.equal(h.menuOpen, false);

  h.document.querySelectorAll('[role="tablist"] [role="tab"]')[0].click();
  await h.waitFor(() => h.state.segment === "chat" && h.openCount >= 2);
  assert.equal(h.state.chat.model, "neon");
  assert.equal(h.state.chat.level, "high");
  assert.deepEqual(h.errors, []);
});

test("Base UI layout: manual level change is captured via picker jslog and reverted", async (t) => {
  const h = await bootGemini({
    layout: "baseui",
    initial: {
      segment: "chat",
      chat: { model: "neon", level: "high" },
      task: { model: "neon" },
    },
  });
  t.after(() => h.close());
  await h.waitFor(() => h.openCount >= 1);

  h.openMenuByUser();
  h.document
    .querySelector('[role="menuitem"][aria-haspopup="menu"]')
    .click();
  const levels = [...h.document.querySelectorAll('[role="menuitemradio"]')].filter(
    (x) => !x.getAttribute("data-test-id")
  );
  assert.equal(levels.length, 3);
  levels[1].click(); // Medium
  assert.equal(h.state.chat.level, "medium");

  await h.waitFor(() => desiredChat(h));
  assert.equal(h.state.chat.level, "high");
  assert.equal(h.menuOpen, false);
  assert.deepEqual(h.errors, []);
});

test("A modal dialog pauses enforcement and it resumes when the dialog closes", async (t) => {
  const h = await bootGemini();
  t.after(() => h.close());
  h.toggleDialog(); // present before the first tick runs
  await h.sleep(1200);
  assert.equal(h.state.chat.model, "auto");
  assert.equal(h.state.chat.level, "low");

  h.toggleDialog();
  await h.waitFor(() => desiredChat(h));
  assert.equal(h.menuOpen, false);
  assert.deepEqual(h.errors, []);
});
