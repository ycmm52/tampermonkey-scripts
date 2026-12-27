# Tampermonkey Scripts

個人 Tampermonkey 油猴腳本合集（GitHub: [ycmm52/tampermonkey-scripts](https://github.com/ycmm52/tampermonkey-scripts)）。每個腳本一個資料夾，內含可直接安裝的 `.user.js`、說明、與（若是修補第三方腳本）原版備份與 diff。

| 腳本 | 用途 | 安裝檔 |
| --- | --- | --- |
| [steam-fast-add-cart](steam-fast-add-cart/) | Chr_ 的 Fast_Add_Cart 修正版：適配 2026-12 新版 Steam 商店，批量匯入/匯出購物車，觀察清單（購物車 ↔ 清單、匯入匯出），外加折扣到期時間、SteamDB 連結圖示、Steam 史低（ITAD） | [steam-fast-add-cart.user.js](steam-fast-add-cart/steam-fast-add-cart.user.js) |
| [steam-family-library-marker](steam-family-library-marker/) | Cliencer Goge 的 Steam 家庭库已有游戏标记 1.39 修正版：適配 2026-11/12 移除 webapi_token 與新版 React 願望單／購物車，同源 /um protobuf 閘道；全語言頁首按鈕、單一白色按鈕配色、家庭庫購買動態自適應表格、購物車（含 bundle 展開）家庭庫高亮（本人已擁有排除、防閃爍、徽章新行不遮字、TM sandbox 修正） | [steam-family-library-marker.user.js](steam-family-library-marker/steam-family-library-marker.user.js) |
| [steam-economy-enhancer-upgraded](steam-economy-enhancer-upgraded/) | TinyKiecoo 的 Steam Economy Enhancer Upgraded 7.10.0 TWD 修正版：依錢包幣別縮放預設價格上下限（TWD normal 5–250 等）、費用依步進四捨五入（TWD NT$1，對齊 Steam 2025-12 新制）、賣價／買價對齊步進、庫存快速販售改以一個步進降價（不再產生 NT$6.99） | [steam-economy-enhancer-upgraded.user.js](steam-economy-enhancer-upgraded/steam-economy-enhancer-upgraded.user.js) |
| [gemini-neon-lock](gemini-neon-lock/) | Gemini app 模式鎖定：對話模式一律 Neon + 思考程度 高；任務模式一律 Neon。支援舊 Angular 與 Chrome 新版 Base UI，以內部 data-mode-id／option test id／segment data-value／tablist／jslog metadata 判斷，涵蓋所有介面語言 | [gemini-neon-lock.user.js](gemini-neon-lock/gemini-neon-lock.user.js) |

## 測試

```bash
npm install
npm test
```

每個腳本的測試在 `tests/`（Node test runner + jsdom），用假的後端或模擬 DOM 驗證真實 userscript 的協定 payload 與 UI 流程；修改腳本後請先跑過再安裝。

## 安裝

1. Chrome 已安裝 Tampermonkey。
2. 用 Chrome 開啟腳本的 `.user.js`（拖進 Chrome 視窗，或在 repo 根目錄執行 `just run` 起本機伺服器後開 `http://127.0.0.1:8123/<script>/<script>.user.js`；`just` 可列出所有指令）。
3. Tampermonkey 會顯示安裝頁，按「安裝」。若為更新同一腳本，會直接覆蓋舊版。
4. 啟用前先停用/移除同名或功能重疊的舊腳本，避免兩個面板或重複徽章。

沒有建置步驟；`.user.js` 就是交付物。

## 目錄慣例

- 一個腳本一個資料夾：`<slug>/<slug>.user.js`、`README.md`。
- 修補第三方腳本時：`patch.diff`（相對 `original/` 的 unified diff）、`original/` 放未改動的原版原始碼，並在標頭與 README 保留原作者與授權。
- 修補版移除 upstream 的 `@updateURL` / `@downloadURL`，避免原作者的舊版把修正版蓋回去；`@namespace` 可沿用原值（如 `steam-family-library-marker`、`steam-economy-enhancer-upgraded`）讓 Tampermonkey 直接原位更新同一條目，或使用獨立值視為另一個腳本（需停用原版）。
- Tag/版本：`@version` 用語意版本；說明改動寫在該腳本 README。

## 原腳本與致謝 / Credits

本 repo 是對以下原作者作品的修補／擴充；每個腳本資料夾內保留 `original/` 原版與 `patch.diff`，授權沿用原腳本：

- **Chr_** — [Steam快速添加购物车 / Fast_Add_Cart (GreasyFork #432190)](https://greasyfork.org/zh-CN/scripts/432190-fast-add-cart)
  - [GreasyFork 個人頁](https://greasyfork.org/zh-CN/users/719636-chr233) · [GitHub chr233/GM_Scripts](https://github.com/chr233/GM_Scripts) · [blog.chrxw.com](https://blog.chrxw.com/scripts.html) · [Afdian](https://afdian.com/@chr233)
  - 授權 AGPL-3.0。`steam-fast-add-cart/` 的原版來源。
- **Cliencer Goge (Cliencer)** — [Steam 家庭库已有游戏标记 (GreasyFork #491817)](https://greasyfork.org/zh-CN/scripts/491817)
  - [GreasyFork 個人頁](https://greasyfork.org/zh-CN/users/1218751-cliencer) · [其樂原帖](https://keylol.com/t943303-1-1)
  - 授權 GPLv3。`steam-family-library-marker/` 的原版來源。
- **oXnMe** — [Steam 购物车增强 (GreasyFork #599082)](https://greasyfork.org/zh-CN/scripts/599082)
  - [GreasyFork 個人頁](https://greasyfork.org/zh-CN/users/1609253-%E5%B0%8F%E7%8C%AB%E5%81%B7%E8%8F%8A) · [GitHub oXnMe](https://github.com/oXnMe)
  - 授權 MIT。`steam-fast-add-cart/` 的折扣到期／SteamDB 圖示／IsThereAnyDeal 史低呈現與暫存架 UI 概念、SteamDB 圖示 SVG 來源（使用者常稱 CycleNine 版）。
- **TinyKiecoo** — [Steam Economy Enhancer Upgraded (GreasyFork #607638)](https://greasyfork.org/zh-TW/scripts/607638-steam-economy-enhancer-upgraded)
  - [GreasyFork 個人頁](https://greasyfork.org/users/795581-tinykiecoo) · [GitHub TinyKiecoo/Steam-Economy-Enhancer-Upgraded](https://github.com/TinyKiecoo/Steam-Economy-Enhancer-Upgraded) · 授權 MIT。`steam-economy-enhancer-upgraded/` 的原版來源。
- **Nuklon** — [Steam Economy Enhancer (GitHub)](https://github.com/Nuklon/Steam-Economy-Enhancer)
  - [GitHub Nuklon](https://github.com/Nuklon) · 授權 MIT。Steam Economy Enhancer Upgraded 的上游原作（2016 原版，MIT 版權宣告保留在 `steam-economy-enhancer-upgraded/` 的 `.user.js` 與 `original/` 內）。
- 本 repo：[github.com/ycmm52/tampermonkey-scripts](https://github.com/ycmm52/tampermonkey-scripts) — 修補整合與測試（AGPL-3.0 / GPLv3 / MIT，依各腳本原授權）。
