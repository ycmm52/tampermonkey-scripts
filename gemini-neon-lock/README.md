# Gemini Neon Lock — 1.0.2

在 [Gemini app](https://gemini.google.com/app) 一律把模式設定成：

- **對話**（Chat）：模型 **Neon** + 思考程度 **高**（High）
- **任務**（Task）：模型 **Neon**

每次開啟頁面、切換對話／任務、換到新對話，或你手動改掉設定後，腳本都會自動改回來；不論 Gemini 介面語言是中文、英文、阿拉伯文或任何語言。

## 安裝

- 安裝檔：[gemini-neon-lock.user.js](gemini-neon-lock.user.js)
- 本機伺服器：`http://127.0.0.1:8123/gemini-neon-lock/gemini-neon-lock.user.js`（在 repo 根目錄執行 `just run`）
- Repo：[ycmm52/tampermonkey-scripts](https://github.com/ycmm52/tampermonkey-scripts)

## 運作方式（全語言）

腳本不讀任何翻譯後的文字按鈕，只用 Gemini 內部的語意屬性：

| 判斷 | 依據 |
| --- | --- |
| 目前模型 | 模式挑選器按鈕的 `jslog`（`BardVeMetadataKey` 的 base64 JSON）→ Neon mode id `e6fa609c3fa255c0`；若 metadata 暫時不在，才用產品名 `Neon` 後備 |
| 對話／任務 | 舊版：`gem-segmented-button[data-value]`（`0` = 對話、`40` = 任務，父層 `gem-segmented-button-selected` 或按鈕 `aria-pressed`）；Chrome 新版 Base UI：`[role="tablist"]` 內兩個 `[role="tab"]`（`aria-selected="true"`，依序為 對話、任務） |
| 模式選單 | 舊版：`gem-menu[data-test-id="gem-mode-menu"]` 內 `gem-menu-item[data-mode-id]`；新版 Base UI：`[role="menu"]` 內 `[data-test-id="bard-mode-option-<mode id>"]` |
| 思考程度選單 | 舊版：`gem-menu-item[value="thinking_level"]`，展開後看 `aria-controls` 子選單或內嵌選項；Chrome 新版 Base UI：`[role="menuitem"][aria-haspopup="menu"]`（展開時有 `data-popup-open` 與 `aria-controls` 子選單） |
| 模型／程度狀態 | 舊版：`aria-label`／`.picker-primary-text`／`.picker-secondary-text`；新版 `aria-label` 只寫「所選模型：Neon」，思考程度在挑選器 `jslog` metadata 第二碼（低=1、中等=4、高=2），所以狀態快照也納入 `jslog` |
| 高思考程度選項 | 該選項的 `jslog` metadata `["e6fa609c3fa255c0", 2, 3]`（舊版）或 `["e6fa609c3fa255c0", 2]`（Chrome 新版 Base UI）；低=1、中等=4、高=2。找不到 metadata 時取第 3 個選項（順序：低→中等→高） |

腳本每 0.8 秒檢查一次目前狀態；若已符合目標只會開一次選單確認並關閉，不會反覆點擊。若你正開著模式選單，或有 `mat-dialog-container` 對話框（例如連接 app 的提示），腳本會先讓開、等關閉後再處理。設定確認後會記住狀態，直到 URL／對話、模式切換或挑選器文字改變才重新檢查。

## 驗證

- `npm test` 內有 `tests/gemini-neon-lock.test.mjs`（Node test runner + jsdom 模擬 Gemini 模式選單 DOM）：涵蓋 自動→Neon+高、任務 Helium→Neon（不碰對話的思考程度）、已設定時不重複開選單、英文／繁體中文／阿拉伯文介面、新對話重置、切換 對話／任務、使用者手動改回後再強制、modal 對話框暫停與恢復，以及三種版面（舊 Angular／舊內嵌／Chrome Base UI）。
- 實頁驗證（ego lite，zh-TW）：1.0.1 在舊版 Angular 版面（`gem-button` 包裝、內嵌思考程度選項）有效：改自動／中等會拉回 Neon 高，任務改 Helium 會拉回 Neon。
- 實頁驗證（Chrome，zh-TW，新版 Base UI）：1.0.2 由 Chrome Tampermonkey 更新後載入，對話模式實測為「所選模型：Neon 高」（`jslog` level code 2、`failures: 0`），切到任務模式會鎖成 Neon（segment 40），切回對話再恢復 Neon 高（segment 0）。

## 限制

依賴 Gemini 前端內部屬性（`data-mode-id`、`data-value`、`value="thinking_level"`、`jslog` metadata）。若 Google 改動這些屬性，腳本會停止動作但不影響頁面；到 `gemini-neon-lock.user.js` 更新對應常數即可。`@match` 只套用 `https://gemini.google.com/app*`，不影響 Gemini 其他頁面。

## 授權

MIT。
