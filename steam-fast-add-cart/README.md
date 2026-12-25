# Steam 快速添加购物车 (Chr_) — 5.9 修正版

原始腳本：GreasyFork [#432190 Fast_Add_Cart v5.0](https://greasyfork.org/zh-CN/scripts/432190-fast-add-cart)，作者 **Chr_**（AGPL-3.0）。
本腳本在 2026-12 Steam 新版商店改版後做了最小修補，並加入 CycleNine「Steam 购物车增强」的**折扣到期時間、SteamDB 圖示連結、Steam 史低**顯示，以及 v5.3 的 **觀察清單**。

- 安裝檔：`steam-fast-add-cart.user.js`
- 相對原版的 diff：`patch.diff`；原版備份：`original/Fast_Add_Cart-5.0.user.js`
- 自動化測試：repo 根目錄 `npm test`（見下方「自動化測試」）

## v5.9 修正（購物車優先：重複項目從觀察清單移除）

- 同一商品同時出現在購物車和觀察清單時，一律以購物車為準：購物車頁載入或按 `↻` 重新讀取後，清單裡已在購物車的條目會自動從觀察清單移除（同時更新 GM storage 與頁籤數量），不再兩邊各留一份。
- 比對規則：`sub/…`／`bundle/…` 條目按 key 比對；`app/…` 條目除了 key，也比對購物車項目的 `appid` 與 `included_appids`（例如購物車買的是 `sub/440408`，清單裡的 `app/1245620` 也會被移除）。共用 appid 但不同商品（例如清單是另一個 sub）不會被誤刪。
- 匯入觀察清單也套用同一規則：已在購物車的條目不會進清單，匯入結果摘要多一行「已在购物车（已从清单移除） N 项」；其餘條目照舊用同源個人化 GetItems 取價。
- 原本「清單條目在購物車時改用購物車列價格」的同步分支由本規則取代（該條目已不在清單裡，也不再需要那段逐項貼合）。
- 測試新增／改寫 5 項（共 50 項全過）：購物車載入自動移除（key 與 appid／`included_appids`）、只移除重複項其餘照常取價、匯入時略過已在購物車的條目、`pruneWatchItemsInCart` 純函式。

## v5.8 新增（只買所選：一次買一件，其餘自動加回）

- 購物車頁籤新增「只买所选 (n)」按鈕：只勾選 1 項時可用。按下並確認後，腳本把其餘項目從購物車移除（待恢復清單存在 `fac_buy_pending`），只留所選項目並前往結帳頁（`checkout.steampowered.com`）。
- 新增 `@match https://checkout.steampowered.com/*`：結帳頁購買完成（收據區出現，或所選項目從購物車消失）後，自動轉回購物車頁並把其餘項目加回購物車。
- 未購買就回到購物車頁（取消結帳）也會自動把其餘項目加回並重新整理；其他商店頁載入時若所選項目已不在購物車（已購買），同樣會自動加回。
- 移除失敗會回滾（把已移除的加回）並提示；待恢復記錄在回讀確認加回成功後才清除。其餘項目以一般自用項目重新加回（購物車內的送禮／私人標記不保留）。
- 測試新增 7 項（共 46 項全過）：按鈕啟用條件、隔離／回滾／恢復、UI 點擊導向結帳、購物車頁／商店頁自動恢復、結帳頁完成判定。

## v5.7 修正（觀察清單與史低也採用正確價格）

- `getStoreItem` 在商店頁改走同源 `/um/StoreBrowse/GetItems/`（帶登入 cookie 的個人化價格）：套裝已擁有部分內容時回傳的 `purchase_options` 就是补齐价；失敗時退回 `api.steampowered.com` JSON。
- 套裝的折扣 %／原價改用個人化的 `combined_discount_pct`／`formatted_price_before_bundle_discount`，與購物車頁顯示的「-33%／NT$ 399」一致。
- 觀察清單在購物車頁載入時會同步價格：在購物車內的條目直接用購物車列金額；其餘條目用同源個人化 GetItems 重新取價（匯入觀察清單也一樣）。
- 史低（IsThereAnyDeal storeLow）改以列表顯示的實際價格（含套裝补齐价）比較 `🔥 史低`。
- 測試新增 5 項（共 39 項全過）：個人化套裝折扣／原價、觀察清單匯入／載入同步、史低比較。

## v5.6 修正（清單價格對齊購物車實際價格）

- 購物車頁籤清單的價格改用購物車行上的實際金額（`GetCart` 的 `price_when_added`），不再用 `GetItems` 的商店標價。
- 套裝（bundle）若已擁有其中部分內容，購物車頁顯示的是「补齐价」（例如「已拥有 1/2」），`GetItems` 回傳的仍是整套標價 → 清單現在與購物車頁顯示一致。
- 這種补齐價與商店標價不同時，清單不再套用整套的折扣 %／原價刪除線，也不把补齐價拿來跟整套的 Steam 史低比「🔥 史低」。
- 觀察清單由購物車搬入時，記錄的也是購物車實際價格。
- 測試新增：套裝購物車價低於商店標價 → 清單顯示購物車價、不顯示整套折扣／原價；目前 34 項測試全過。

## v5.5 修正（購物車清單順序與頁面對齊）

- 購物車清單現在依照**購物車頁面上實際顯示的列順序**排列：用每列的 `/sub/`、`/bundle/`、`/app/` 連結對回商品，而不是直接用 `GetCart` 回傳的 line_items 順序。
- 頁面 React 重繪、延遲載入或搬移後列順序改變時，1.5 秒巡檢會比對並自動重排清單列。
- 頁面上沒有可對應的可見列時（例如空的 jsdom 測試頁），退回 `GetCart` 的原始順序；對不出的項目接在後面。
- 測試新增：DOM 顯示 bundle 在前、API 回傳 sub 在前 → 面板清單必須是 DOM 順序；目前 26 項測試全過。

## v5.4 介面更新（購物車頁籤改成清單、可多選搬移）

- **購物車頁籤改成和觀察清單相同的列表樣式**：頁籤上有數量（`🛒 购物车 N` / `☆ 观察清单 N`）、清單每列有勾選框、商品名稱、`sub/…` 編號、折扣／價格／到期／史低與 SteamDB 圖示，右側是「☆ 观察」按鈕。
- **可逐項勾選後搬移**：兩邊頁籤都有「全選」與所選數量按鈕（`观察已选 (N)` / `选中 → 购物车 (N)`）；也可用單列按鈕一項一項搬。
- **每個頁籤只留自己的方向**：購物車頁籤只有「观察已选」「购物车全部 → 观察清单」；觀察清單頁籤只有「选中 → 购物车」「全部 → 购物车」，不再放反方向按鈕。
- 舊版「批量工具」（匯入／匯出購物車文字框、僅打折、轉送禮／轉自用、複製／清除／刷新、歷史、清空購物車、幫助）收進列表下方的可折疊區塊，功能不變。
- 原有「購物車優惠」獨立區塊已整合進購物車清單列，不再重複顯示；空購物車顯示「购物车为空」，右上 `↻` 重新讀取。

## v5.3 新增（觀察清單 Watchlist）

面板新增頁籤「购物车 / 观察清单 N」，清單存在 GM storage（`fac_watchlist`），跨頁保留，供「還在考慮買不買」的暫存分類。

- **購物車 → 清單**：
  - 購物車優惠列右側「☆ 观察」按鈕
  - 每個購物車列標題旁的「☆ 观察」按鈕
  - 觀察清單頁籤的「购物车全部 → 观察清单」
- **清單 → 購物車**：每項「→ 购物车」、清單頁籤的「全部 → 购物车」。`app/…` 匯入項會用 GetItems 的 `best_purchase_option` 解析成目前可買的 `sub`/`bundle`。
- **匯入 / 匯出**：觀察清單頁籤的文字框，一行一項；支援商店連結、SteamDB 連結、`app/123`、`a/123`、`sub/123`、`s/123`、`bundle/123`、`b/123`、裸數字 AppID；`#` 後面是備註。匯出格式與購物車匯入相容（`sub/123 #名稱 💳 … 🔖 …`），可直接貼回購物車頁籤匯入。
- **搬移邏輯（修正 oXnMe 版「暫存架」的痛點）**：
  - 購物車 → 清單：先把記錄寫入清單 → 呼叫 `POST /um/AccountCart/RemoveItemFromCart/`（`1 line_item_id`, `2 user_country`）→ 再 `GetCart` 回讀，確認該 line item 真的不在購物車，才算成功；失敗會把剛寫入的清單記錄**回滾**，因此不會「兩邊都有」或「兩邊都沒有」。不再依賴點擊 DOM 移除按鈕，也不再要求商品必須有折扣資料或折扣未到期（oXnMe 版只處理 discounted 商品）。
  - 清單 → 購物車：`AddItemsToCart`（`packageid`/`bundleid` + flags）→ `GetCart` 回讀確認購物車有該 package/bundle 才從清單移除；已在購物車的項目直接移出清單；失敗項目留在清單，於該列顯示 `lastError`。國家碼沿用頁面 `Config` / SSR `storeBrowseContext.country_code` / cookie 的多層解析（oXnMe 版在新 SSR 頁面會退回 `CN`，呼叫 AddItemsToCart 容易失敗或加錯區）。
  - 成功搬移後自動重新整理購物車頁（與 v5.1 匯入流程相同），讓 React 購物車與清單同步。
- **修正**：空購物車時優惠區不再顯示「讀取失敗」，改為「购物车为空」。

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

**尚未由本人驗證**：以有你 Steam 登入 session 的真實購物車跑一輪（優惠區塊的 GetCart 路徑、ITAD 真實 `GM_xmlhttpRequest` 請求，以及 v5.3 的 `RemoveItemFromCart` / 觀察清單搬移）。若觀察清單搬移失敗，把 F12 Console 的 `[FAC]` 訊息與錯誤對話框內容貼給我。

### v5.3 自動化測試

```bash
cd 這個 repo 根目錄
npm install        # 只有 jsdom (devDependency)
npm test
```

- `tests/core.test.mjs`：從 userscript 的 `FAC_CORE_START/END` 區塊抽出純函式測試（連結解析、匯入去重、清單正規化、合併、匯出格式 round-trip）。
- `tests/watchlist.test.mjs`：用 jsdom 載入完整 `steam-fast-add-cart.user.js`，搭配 `tests/helpers/harness.mjs` 的模擬 Steam 後端（`GetCart` / `AddItemsToCart` / `RemoveItemFromCart` / `GetItems` 的真實 protobuf 格式），涵蓋：
  - 購物車 → 清單成功（`RemoveItemFromCart` payload 的 line_item_id + country=TW、GetCart 回讀、清單記錄與 DOM）；
  - 移除沒生效 / HTTP 500 → 回滾清單，不留下「兩邊都有」；
  - 全部搬移、清單 → 購物車批次加購、加購未生效時保留清單並記 `lastError`、已在購物車直接移出清單；
  - `app/730` 匯入 → 用 `best_purchase_option` 解析為 `sub/555` 再加購；
  - 文字框匯入/匯出、重複與無效行、刪除；優惠列「☆ 观察」、列內「☆ 观察」、頁籤按鈕的 UI 事件；
  - v5.4：兩頁籤只顯示各自方向按鈕、全選、勾選後「观察已选／选中 → 购物车」只搬被勾選的項目；
  - v5.5：購物車清單列順序依頁面實際列順序（DOM）排列，而非 API 順序。
  - v5.6：套裝購物車補齊價與商店整套標價不同時，清單顯示購物車實際價格，且不套用整套折扣／原價。
  - v5.7：同源個人化 GetItems（套裝补齐价、combined 折扣）；觀察清單載入／匯入同步正確價格；史低改用實際價格比較。
  - v5.8：只買所選（一次買一件）：其餘項目先移出、購買完成或回到購物車後自動加回。
  - v5.9：購物車優先——已在購物車的觀察清單條目（key／appid／`included_appids` 比對）自動移除，匯入時也略過。
- 目前 50 項測試全數通過（`node --test tests/*.test.mjs`）。

## 安裝

1. 在 Tampermonkey 停用（或移除）舊的「Steam快速添加购物车」與「Steam 购物车增强」（避免重複面板/徽章）。
2. 用 Chrome 開 `steam-fast-add-cart.user.js`，Tampermonkey 會跳安裝/更新頁，按「安裝」。
3. 重新整理 `https://store.steampowered.com/cart/`。

版本為 5.9、namespace 為 `https://blog.chrxw.com/fac-patch`、已移除 GreasyFork 的 updateURL，不會被上游 5.0 蓋回去。

## 致謝與授權

- 原版 Fast_Add_Cart：**Chr_**（AGPL-3.0）— [GreasyFork #432190](https://greasyfork.org/zh-CN/scripts/432190-fast-add-cart)（[GreasyFork 個人頁](https://greasyfork.org/zh-CN/users/719636-chr233)、[GitHub chr233/GM_Scripts](https://github.com/chr233/GM_Scripts)、[blog.chrxw.com](https://blog.chrxw.com/scripts.html)）。
- 「折扣到期 / SteamDB / 史低」的呈現方式與 IsThereAnyDeal 查詢流程參考 **oXnMe** 的 [Steam 购物车增强 (GreasyFork #599082)](https://greasyfork.org/zh-CN/scripts/599082)（[GreasyFork 個人頁](https://greasyfork.org/zh-CN/users/1609253-%E5%B0%8F%E7%8C%AB%E5%81%B7%E8%8F%8A)、[GitHub oXnMe](https://github.com/oXnMe)，MIT；使用者所稱 CycleNine 版）；SteamDB 圖示 SVG 取自該腳本。
- v5.3 觀察清單的 UI 概念（暫存架／頁籤／匯入匯出）參考同一個 oXnMe 腳本；搬移流程改為走 AccountCart API 並回讀驗證，不沿用其 DOM 點擊與折扣天數門檻。
- 本修補版依 AGPL-3.0 釋出；repo：[github.com/ycmm52/tampermonkey-scripts](https://github.com/ycmm52/tampermonkey-scripts)。
