# Steam 快速添加购物车 (Chr_) — 5.2 修正版

原始腳本：GreasyFork [#432190 Fast_Add_Cart v5.0](https://greasyfork.org/zh-CN/scripts/432190-fast-add-cart)，作者 **Chr_**（AGPL-3.0）。
本腳本在 2026-12 Steam 新版商店改版後做了最小修補，並加入 CycleNine「Steam 购物车增强」的**折扣到期時間、SteamDB 圖示連結、Steam 史低**顯示。

- 安裝檔：`steam-fast-add-cart.user.js`
- 相對原版的 diff：`patch.diff`；原版備份：`original/Fast_Add_Cart-5.0.user.js`

## v5.2 新增（購物車優惠資訊）

面板底部多一個「购物车优惠」區塊，逐項列出購物車商品：

- 名稱（連到商店頁）、折扣 %、現價、原價（刪除線）
- **折扣到期倒數**：`⏳ 剩 16 天 17 小時`（來自 `IStoreBrowseService/GetItems` 的 `purchase_options[].active_discounts[].discount_end_date`，滑鼠移上去看絕對到期時間；24h/72h/7天 內顏色分級）
- **SteamDB** 圖示連結：`https://steamdb.info/sub/<packageid>/` 或 `/bundle/<bundleid>/`
- **Steam 史低**：`史低 NT$ …`；若目前價格 ≤ 史低，顯示 `🔥 史低`（資料來自 IsThereAnyDeal 的 Steam 商店 `storeLow`，與 CycleNine 版同源）

同一組徽章、SteamDB 圖示、史低標籤會像 CycleNine 版一樣貼在**每個購物車列標題旁**（`⏳ 剩 …`、SteamDB icon、`史低 NT$ …` / `🔥 史低`）。React 重繪、頁面重載後會自動補掛；每 5 秒更新倒數。面板右上 `↻` 可重新讀取購物車並刷新（會強制重查 ITAD 史低）。

### 資料來源與快取

| 資料 | 來源 | 快取 |
| --- | --- | --- |
| 折扣到期 / 折扣% / 現價原價 / included_appids | `api.steampowered.com/IStoreBrowseService/GetItems/v1`（`include_basic_info` + `include_all_purchase_options`） | 每次頁面載入重抓 |
| SteamDB 連結 | 由 item kind + id 組出 | 無 |
| 史低 | IsThereAnyDeal：首頁取 `token` → `api.isthereanydeal.com/lookup/id/shop/61/v1`（Steam shop 61，key 為 `sub/<packageid>` 或 `bundle/<bundleid>`）→ `isthereanydeal.com/api/game/info/`（取 `deals[shop=61].storeLow`，台幣 TWD） | gid 持久、史低 6 小時、查無 30 分鐘；ITAD 需 `GM_xmlhttpRequest`，每項間隔 250ms |

未登入的匿名購物車拿不到 `um/AccountCart/GetCart` 時，會退回解析購物車頁 SSR 的 `queryData.line_items`，因此優惠/史低在未登入的匿名購物車也能顯示。

## v5.1 修補（2026-12 Steam 改版）

Steam 2026-12 換成新版 React 商店，移除 `webapi_token`，改用同源 cookie + `/um/AccountCart/...` 閘道；原版 5.0 的斷點與修法：

1. **設定讀取**：新版購物車沒有 `#application_config`，原碼會對 `SSR.loaderData[0]` 做 `JSON.parse` 直接拋錯；`storelanguage = LANGUAGE` 拼字錯在 strict mode 也是 ReferenceError。改為 `window.Config` / `SSR.loaderData` / `#valve-ssr-data` / cookie / html lang 多層 fallback。
2. **資料層改寫**（對齊新版商店前端）：
   - 讀購物車：`GET /um/AccountCart/GetCart/`（protobuf）
   - 加購：`POST /um/AccountCart/AddItemsToCart/`（protobuf）；失敗才退回頁面表單 `POST /cart/addtocart?redirect=1`（帶 `sessionid`）
   - 轉送禮／轉自用：`POST /um/AccountCart/ModifyLineItem/`（protobuf）
   - 清空：`POST /um/AccountCart/DeleteCart/`
   - 所有變更後都用 `GetCart` 回讀驗證（POST 會 302，不能只看狀態碼）
3. **面板掛載**：新版購物車由 React 渲染，頁面同時存在隱藏的 SSR 模板（原選擇器會命中 `display:none`、寬高 0 的節點）。改為掛到可見的購物車主面板內容區之前；被重繪移除時每 1.5 秒自動補掛，輸入內容保留。
4. **Bug 修正**：`Swal.fire()` 回傳 Promise、原碼呼叫 `dialog.close()` 會拋錯 → `Swal.close()`；匯出空輸入框漏 `await` 會寫入 `[object Promise]`；匯入／匯出／修改失敗改成明確的錯誤對話框。

## 驗證狀態

已在 headless Chrome + 未登入匿名購物車實測（真實 Steam GetItems + 模擬 ITAD 回應；ITAD 端點本身另以單機 curl 對真實站台驗證過）：

- 面板可見並有非零尺寸、React 移除後 1.5 秒補掛、文字保留 ✔
- 匯入：GetItems → `AddItemsToCart` protobuf（TW / packageid / flags）→ 回讀驗證成功；`AddItemsToCart` 失敗時退回 `/cart/addtocart` 表單 ✔
- 匯出、轉自用、轉送禮（gift_info / 旗標）payload 解碼正確 ✔
- 優惠區塊：`-35% / NT$ 1,163.00 / 原價 1,790.00 / 剩 16 天 17 小時`；多商品時逐項顯示（艾尔登法环 史低 1,074；黑神话：悟空 史低 790）✔
- 列內徽章：SteamDB 連結為 `steamdb.info/sub/440408/`、`/sub/847489/`，每列各自對應正確遊戲 ✔
- ITAD 請求：首頁 token → lookup（body `["sub/440408"]`，headers 帶 `ITAD-SessionToken` + `Cookie: country=TW; sess2=…`）→ info（`{"gid":…}`）；`priceCents <= storeLow` 時顯示 `🔥 史低` ✔
- 舊版商店頁（`#application_config`）初始化無錯誤 ✔

**尚未由本人驗證**：以有你 Steam 登入 session 的真實購物車跑一輪（優惠區塊的 GetCart 路徑與 ITAD 真實 `GM_xmlhttpRequest` 請求）。若 ITAD 顯示「史低查詢中…」不消失，把 F12 Console 的 `[FAC]` 訊息貼給我。

## 安裝

1. 在 Tampermonkey 停用（或移除）舊的「Steam快速添加购物车」與「Steam 购物车增强」（避免重複面板/徽章）。
2. 用 Chrome 開 `steam-fast-add-cart.user.js`，Tampermonkey 會跳安裝/更新頁，按「安裝」。
3. 重新整理 `https://store.steampowered.com/cart/`。

版本為 5.2、namespace 為 `https://blog.chrxw.com/fac-patch`、已移除 GreasyFork 的 updateURL，不會被上游 5.0 蓋回去。

## 致謝與授權

- 原版 Fast_Add_Cart：Chr_（AGPL-3.0）
- 「折扣到期 / SteamDB / 史低」的呈現方式與 IsThereAnyDeal 查詢流程參考 **Steam 购物车增强**（GreasyFork #599082，作者 oXnMe / 使用者所稱 CycleNine 版，MIT）；SteamDB 圖示 SVG 取自該腳本。
- 本修補版依 AGPL-3.0 釋出。
