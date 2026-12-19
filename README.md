# Tampermonkey Scripts

個人 Tampermonkey 油猴腳本合集。每個腳本一個資料夾，內含可直接安裝的 `.user.js`、說明、與（若是修補第三方腳本）原版備份與 diff。

| 腳本 | 用途 | 安裝檔 |
| --- | --- | --- |
| [steam-fast-add-cart](steam-fast-add-cart/) | Chr_ 的 Fast_Add_Cart 修正版：適配 2026-12 新版 Steam 商店，批量匯入/匯出購物車，觀察清單（購物車 ↔ 清單、匯入匯出），外加折扣到期時間、SteamDB 連結圖示、Steam 史低（ITAD） | [steam-fast-add-cart.user.js](steam-fast-add-cart/steam-fast-add-cart.user.js) |
| [steam-family-library-marker](steam-family-library-marker/) | Cliencer Goge 的 Steam 家庭库已有游戏标记 1.34 修正版：適配 2026-11/12 移除 webapi_token 與新版 React 願望單，同源 /um protobuf 閘道；全語言頁首按鈕、單一白色按鈕配色、家庭庫購買動態自適應表格（預設近 30 天 + 搜尋） | [steam-family-library-marker.user.js](steam-family-library-marker/steam-family-library-marker.user.js) |

## 測試

```bash
npm install
npm test
```

每個腳本的測試在 `tests/`（Node test runner + jsdom），用假的 Steam 後端驗證真實 userscript 的協定 payload 與 UI 流程；修改腳本後請先跑過再安裝。

## 安裝

1. Chrome 已安裝 Tampermonkey。
2. 用 Chrome 開啟腳本的 `.user.js`（拖進 Chrome 視窗，或在本機以 `python3 -m http.server 8123 --bind 127.0.0.1` 起服務後開 `http://127.0.0.1:8123/<script>/<script>.user.js`）。
3. Tampermonkey 會顯示安裝頁，按「安裝」。若為更新同一腳本，會直接覆蓋舊版。
4. 啟用前先停用/移除同名或功能重疊的舊腳本，避免兩個面板或重複徽章。

沒有建置步驟；`.user.js` 就是交付物。

## 目錄慣例

- 一個腳本一個資料夾：`<slug>/<slug>.user.js`、`README.md`。
- 修補第三方腳本時：`patch.diff`（相對 `original/` 的 unified diff）、`original/` 放未改動的原版原始碼，並在標頭與 README 保留原作者與授權。
- 修補版使用獨立 `@namespace`，並移除 upstream 的 `@updateURL` / `@downloadURL`，避免原作者的舊版把修正版蓋回去。
- Tag/版本：`@version` 用語意版本；說明改動寫在該腳本 README。
