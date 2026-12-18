# Steam快速添加购物车 (Chr_) — 2026-12 新版商店修正版

原始腳本：GreasyFork [#432190 Fast_Add_Cart v5.0](https://greasyfork.org/zh-CN/scripts/432190-fast-add-cart)，作者 Chr_（AGPL-3.0）。
本目錄是針對 Steam 2026-12 商店改版的最小修補版（v5.1），UI 與功能流程沿用原版。

## 為什麼壞掉

Steam 2026-12 換成新版 React 商店，移除 `webapi_token`，並改用「同源 cookie + `/um/AccountCart/...` 閘道」鑑權。原版有幾個致命點：

1. 購物車頁沒有 `#application_config`，落入 `else` 分支後 `JSON.parse(SSR.loaderData[0])` 對物件 parse 直接拋錯，整個腳本中止；`accessToken` 也不存在了。
2. 舊版 `IAccountCartService/...?access_token=` 端點已失效。
3. 舊頁面分支有 `storelanguage = LANGUAGE` 拼字錯誤（strict mode 下 ReferenceError）。
4. `Swal.fire()` 回傳 Promise，原碼呼叫 `dialog.close()` 會拋錯；匯出按鈕在輸入框為空時漏了 `await`，會寫入 `[object Promise]`。

## 5.1 修正內容

- **設定讀取**：`#application_config` → `window.Config` / `SSR.loaderData` / `#valve-ssr-data` / cookie 多層 fallback（語言、國家、匯率格式）。
- **資料層改寫**（對齊新版商店前端）：
  - 讀購物車：`GET /um/AccountCart/GetCart/`（protobuf，含 `price_when_added.formatted_amount`）
  - 加購：`POST /um/AccountCart/AddItemsToCart/`（protobuf）；失敗時備援 `POST /cart/addtocart?redirect=1` 表單（帶 `sessionid`）
  - 轉送禮／轉自用：`POST /um/AccountCart/ModifyLineItem/`（protobuf）
  - 清空：`POST /um/AccountCart/DeleteCart/`
  - 所有變更都再用 `GetCart` 回讀驗證（因為 POST 會 302，不能只看狀態碼）
- **UI 掛載**：新版購物車由 React 渲染，頁面裡同時存在隱藏的 SSR 模板，原本的選擇器會命中隱藏節點（面板寬高 0、看不到）。改為掛到「可見的購物車主面板」內容區之前；被重繪移除時每 1.5 秒自動補掛，輸入內容保留。
- **Bug 修正**：`dialog.close()` → `Swal.close()`；匯出空輸入框補 `await`；匯入錯誤文案修正；清空後回讀確認。

原始碼 diff 見 `patch.diff`，原版 5.0 備份在 `original/`。

## 安裝

1. 在 Tampermonkey 停用（或移除）舊的「Steam快速添加购物车」以免出現兩個面板。
2. 用 Chrome 開啟本機伺服器上的 `fac-patched.user.js`（例：`http://127.0.0.1:8123/fac-patched.user.js`），Tampermonkey 會跳出安裝頁，按「安裝」。
   - 或把 `fac-patched.user.js` 下載後拖進 Chrome 視窗。
3. 重新整理 `https://store.steampowered.com/cart/`。

版本為 5.1、namespace 改為 `fac.local.patch` 並移除 GreasyFork 的 updateURL，避免被 5.0 蓋回去。若之後 Chr_ 更新到 5.2+ 並支援新版商店，可再換回官方版。

## 驗證狀態

已在新版購物車頁（未登入）以 headless Chrome 實測：

- 面板掛載在可見位置（x=15,y=195,w=712,h=222）、React 移除後自動補掛（值保留）✔
- 匯入：GetItems 取價（NT$ 475.00、中文名稱）→ `AddItemsToCart` protobuf（TW、packageid 54029、flags）→ 回讀驗證 → 成功提示 ✔
- 匯入備援：`AddItemsToCart` 失敗時改送 `/cart/addtocart` 表單（snr/action/sessionid/subid）✔
- 匯出：`GetCart` 解出 line item、`formatted_amount` 保留 → 輸出 `sub/54029 #优先状态升级 💳 NT$ 475.00` ✔
- 轉自用：`ModifyLineItem` 內容為 `field1=id`、`field2=TW`、`field10=""`、`flags{is_gift:0}` ✔
- 轉送禮：輸入好友代碼後 `gift_info` 帶 `accountid_giftee`、`Send by Fast_Add_Cart`、旗標 `is_gift:1` ✔
- 會話失效時顯示明確錯誤對話框（「导出失败: 读取购物车失败…」）✔
- 舊版商店頁（`#application_config`）初始化無錯誤 ✔

**尚未驗證**：用真實已登入的 Steam 帳號送出加購／修改／清空（需要你的登入 session；headless 環境沒有你的 cookie）。請安裝後在真實購物車頁測一次匯入、匯出、轉送禮；有錯誤把 Console（F12）紅字貼給我。
