# Steam 家庭库已有游戏标记 (Cliencer Goge) — 1.39 修正版

原始腳本：GreasyFork [#491817 Steam 家庭库已有游戏标记](https://greasyfork.org/zh-CN/scripts/491817-steam-%E5%AE%B6%E5%BA%AD%E5%BA%93%E5%B7%B2%E6%9C%89%E6%B8%B8%E6%88%8F%E6%A0%87%E8%AE%B0) v1.32（最後更新 2025-10-28），作者 **Cliencer Goge**，GPLv3。
2026-11/12 Steam 商店更新（移除 `webapi_token`、逐步換成 React 頁面）後失效；本版重接資料層與被移除的頁面 API，原功能與 UI 保留，並在 1.34 修掉語言限定與表格 UI 問題、1.35 加入購物車頁家庭庫高亮（含 bundle 展開比對）。

- 安裝檔：`steam-family-library-marker.user.js`
- 相對原版的 diff：`patch.diff`；原版備份：`original/Steam-Family-Library-Marker-1.32.user.js`

## 1.39 更新（購物車：不再遮字、徽章固定新行）

- 移除 `.fac_family_cart_hit` 的左側 inset 色條（原本 row 左緣 3px 會蓋到「Includes…／包含…」的第一個字）；保留淡綠底色＋徽章作高亮，列本身不再有 `box-shadow`。
- 徽章改用滿寬 wrapper `.fac_family_cart_flag_row`（`display:flex; flex-basis:100%; width:100%`）放在標題元素之後：不論標題長短或父層 flex 排版，`家庭库已有 X/Y` 與 `已拥有 X/Y` 都固定自成新行。
- `#fac_family_style` 加 `data-fac-ver="139"`；偵測到舊版殘留樣式（例如舊腳本還在頁面上）會直接替換成新 CSS，避免舊色條規則殘留。
- 實測（ego lite 登入帳號、英文／中文購物車）：高亮列 `box-shadow: none`、徽章 wrapper 354px 滿寬、徽章 `flagNewLine: true`、與 Includes／包含 文字重疊 `false`。

## 1.37–1.38 更新（購物車：本人已擁有 vs 家庭共享、防閃爍、徽章不重疊）

- **本人已擁有不算家庭庫**：以 `GameInfo[appid].owners.includes(saves.steamid)` 判別本人已擁有，與「家庭庫其他成員擁有」分開：
  - 家庭庫（其他成員）擁有 → 綠色徽章 `家庭库已有 X/Y`＋列高亮（`familyOnly / 全部`）。
  - 只有本人已擁有 → 灰藍徽章 `已拥有 X/Y`，**不計入**「家庭庫已有」、不觸發綠色列高亮（Steam bundle 不會向你收已擁有項目的費用）。
  - 單一遊戲：`在家庭库中`（家庭）／`已拥有`（本人）；tooltip 分列 `已拥有（本人）`、`家庭库已有（成員名）`、`未拥有`。
  - 實測：Mina the Hollower + Titan Souls → Titan Souls 本人已擁有、挖掘者米娜由「貢啊丸」家庭庫擁有 → 徽章 `家庭库已有 1/2`（不計 Titan Souls）＋列高亮；Denshattack! + Haste 與 Vampire Survivors x In Stars and Time 都只有本人已擁有的那一款 → `已拥有 1/2`、不列高亮。
- **不再閃爍**：標記更新改為 idempotent（class / text / title 沒變就不寫 DOM）；MutationObserver 忽略自身徽章與 `.fac_marks` 的變動、移除 `characterData` 監聽。實測穩定後 2.6 秒內徽章 DOM 變動 = 0（之前每次 setTimeout 自觸發無限重寫造成閃爍）。
- **徽章不再重疊「包含 N 個項目 / Includes N items」**：徽章改放在標題元素之後自成一行（`insertAdjacentElement('afterend')`、`width:max-content`、`margin-top:4px`），不在標題 div 內與文字擠在同一行；實測徽章下緣 y=536、包含文字上緣 y=544（8px 間距），無重疊。

## 1.36 更新（Tampermonkey sandbox 修正）

- 原因：v1.35 在 Tampermonkey 的 sandbox 內直接讀 `window.SSR` / `window.Config` / `g_AccountID`，但 sandbox 的 `window` 不是頁面真正的 window（頁面 globals 不存在）；只有用一般頁面 eval 測試時才會正常，導致實際在 Tampermonkey 內購物車完全沒有高亮。
- 修法：`@grant unsafeWindow`，以 `var PAGE = unsafeWindow || window` 讀取 `PAGE.SSR`、`PAGE.Config`、`PAGE.g_AccountID`、`PAGE.g_ServerTime`。
- 已用 ego lite（已登入 Steam 的真實帳號）以「sandbox 模擬」（`window` 無頁面 globals、只有 `unsafeWindow` 有）驗證：v1.35 → 0 高亮；v1.36 → 購物車 3 列全部高亮（2/2、1/2、1/2），與購物車增強腳本同一頁共存正常。

## 1.35 更新（購物車頁：家庭庫標記）

- 新版 React `/cart/`：解析 `window.SSR.renderContext.queryData` 的 `cart_items[].store_item`（`included_appids`、`included_items.included_apps`、`included_packages`），把每個購物車項目展開成**實際 appid 清單**，bundle／package 都會拆開逐一與家庭庫比對（不是只比 bundle ID）。
- 只要內含任一遊戲已在家庭庫，該列底色淡綠＋左側 3px `#06cfbe` 高亮；標題旁徽章：單一遊戲「在家庭库中」、組合包「家庭库已有 X/Y」；滑鼠停留顯示已擁有（含成員數）／未擁有清單；列內「包含 N 个项目」的已擁有遊戲連結加綠色 ✓。
- React 重繪、移除項目或列重用時自動清理／重貼（MutationObserver + 1.5 秒；列上 `dataset` key 變更就重建）；若固定的列 class 不在，退回由「移除」按鈕往上找（涵蓋多語言字樣）。
- 實測帳號購物車 3 個 bundle：Mina the Hollower + Titan Souls → `家庭库已有 2/2`（Titan Souls、挖掘者米娜都擁有）；Denshattack! + Haste → `1/2`（救命！怎么又塌了! 已擁有、电车炫客未擁有）；Vampire Survivors x In Stars and Time → `1/2`（Vampire Survivors 已擁有、In Stars And Time 未擁有）。三列皆高亮，tooltip 與 ✓ 正確，無 JS 錯。

## 1.34 更新

- **語言無關的頁首選單定位**：原本用 `div[aria-label="商店菜单"]`，英文／日文頁面是 `Store menu`／`ストアメニュー`，所以按鈕在非中文頁面不會出現。改成找可見的 `div[role="navigation"]` 中同時含 `/wishlist` 與 `/cart` 連結的容器（找不到再退回連結父層 fallback）。英文、日文、簡中、新版願望單皆實測出現按鈕。
- **按鈕顏色統一**：頁首「我的家庭库」按鈕的圖示、文字、數字全部 `#ffffff`（hover 也是白色），不再有灰／白多色混在一起。
- **語言參數完整對應**：`GetSharedLibraryApps` 的 `language` 依 `#application_config`／`window.Config.LANGUAGE`／`<html lang>` 對應（英、日、繁中、德、法、西、義、葡、俄、泰、越、韓…），後備改為 `english`，不再一律 `schinese`。
- **家庭库游戏购买动态**：
  - 預設只列 **近 30 天**（目前 148 筆，其中 86 筆綠色新增），可按「全部 (15430)」切換；支援依遊戲名稱、購買者、AppID 即時搜尋。
  - 對話框改為 `min(1180px, 96vw)` 自適應、表格 `max-height: 66vh`、表頭 sticky、深色配色、列高精簡，無水平滾動；不用再從 15,430 列慢慢滑。

## 為什麼壞

1. **webapi_token 被移除**（2026-11-30 ~ 12-02 官方更新）：`application_config` 的 `data-store_user_config` 不再有 `webapi_token`，`access_token` 變成 undefined。舊 `api.steampowered.com/IFamilyGroupsService/GetFamilyGroupForUser|GetSharedLibraryApps` 與 `IPlayerService/GetPlayerLinkDetails` 現在全部 401 Unauthorized。
2. **新式 React 頁面沒有舊全域**：目前 `/wishlist/`、`/cart/` 已是新版，沒有 `g_AccountID`、`g_ServerTime`、`application_config`、`ShowConfirmDialog`/`ShowAlertDialog`/`ShowBlockingWaitDialog`；原腳本第 56 行直接 `ReferenceError: g_AccountID is not defined`，整支腳本中止。舊願望單 DOM（`#wishlist_ctn`、`.wishlist_row`）在新版也不存在。
3. **舊頁 markup 也變了**：搜尋頁每列不再有 `[style*="clear: left;"]` 的清除節點，原 `addflag()` 在那裡 `.nextSibling` 取 null 崩潰，第一次標記家庭遊戲的搜尋列就拋錯，後續註冊中斷。

## 1.33 修了什麼

- **資料層改走商店同源 `/um/` protobuf 閘道**（cookie 認證、免 token）：
  - `GET /um/FamilyGroups/GetFamilyGroupForUser/?input_protobuf_encoded=…`
  - `GET /um/FamilyGroups/GetSharedLibraryApps/?input_protobuf_encoded=…`
  - `GET /um/Player/GetPlayerLinkDetails/?input_protobuf_encoded=…`
  - 內建小型 protobuf 編解碼器（無外部依賴）；`exclude_reason == 0` 才收、`owner_steamids` 轉字串、保留 `name`/`time`/`icon_hash`；`lastupDateTime` 用 `g_ServerTime` 或 `Date.now()`。
  - 實測編碼注意：`GetSharedLibraryApps.family_groupid` 必須 fixed64（送 varint 會回 `X-eresult: 2`）、`GetFamilyGroupForUser.steamid` 與 `GetPlayerLinkDetails.steamids` 用 varint；閘道會在未登入/過期時回 `X-eresult: 8` 或 HTML，腳本會顯示可讀錯誤。
- **認證/啟動 fallback**：舊頁讀 `#application_config` 的 `data-userinfo`；新 React 頁從 `window.SSR.loaderData` / `renderContext` 遞迴找 `steamid` 並反推 `accountid`；最後才退回 `g_AccountID`。`g_ServerTime` 不存在時用本機時間。
- **自製深色對話框**：取代 Steam 舊全域 `ShowConfirmDialog`、`ShowAlertDialog`、`ShowBlockingWaitDialog`，支援 `.done/.fail/.Dismiss()` 介面；設定面板的 Chart.js 圖表、掃描確認/轉圈/完成提示都照常。掃描失敗會先關轉圈再顯示錯誤（不再卡死）。
- **新版 React 願望單標記**：用 `data-rfd-drag-handle-draggable-id="WishlistItem-<appid>-<n>"` 定位列，在標題 `<a>` 後注入綠色「在家庭库中」徽章（`.fac_family_flag`、#06cfbe）；`MutationObserver` + 1.5 秒 timer 重貼，虛擬列表捲動後新列也會補。頁首「我的家庭库」按鈕若被 React 重繪移除，0.6 秒內補回。
- **舊頁標記**：首頁、搜尋、舊願望單、分類、詳情頁 banner、SteamDB tooltip / keylol 連結全部保留；`addflag()` 插入位置若找不到舊的清除節點就退回 `appendChild`（修正搜尋頁崩潰）。
- **修掉原版潛在 bug**：`start()` 內用到 `isdialog` 卻沒傳入（掃描成功後可能不關轉圈/不跳完成提示）→ 改成 `start(isdialog)`。
- `@version` 1.32 → 1.33，移除 `@downloadURL`/`@updateURL`。**`@namespace` 保留原值** `http://tampermonkey.net/`，所以 Tampermonkey 會把 1.33 當原腳本更新（同一條目覆蓋），不會多出第二份。

## 驗證（ego-lite，已登入真實帳號，store.steampowered.com）

- **完整掃描流程**（權限提示 → 確認 → 轉圈 → 完成）：家庭名稱「自用」、6 位成員（名字由 `GetPlayerLinkDetails` 取得）、**15430** 個共享遊戲（`exclude_reason == 0`）；saves 序列化 2,508,139 bytes；`lastupDateTime` 更新；完成框顯示「已将15430个家庭库游戏记录到本地缓存。」；Console 無錯。
- **設定對話框**（舊首頁與新版願望單都測）：Chart.js canvas 586×293 非零、6 組資料、標籤 `avgn / ycmm / Foer123 / 貢啊丸 / ZeroIsaacSama / Solitude`；「查看最近購買的遊戲」「現在掃描家庭庫」「清空庫記錄」按鈕都在。
- **新版願望單**：可見 14 列中 8 列屬於家庭庫 → 8 枚綠色徽章（#06cfbe，67×18），貼在標題旁不破版；頁首「我的家庭库 15430」正常。
- **舊搜尋頁**：49 列不再拋錯，家庭遊戲（艾爾登法環、黑夜君臨、黃金樹幽影、Morbid 等）有標記。
- **舊詳情頁** `/app/1245620/`：出現「在家庭库中」與 banner「您的 Steam 家庭库中已有《艾尔登法环》」、「查看贡献者」按鈕。
- **新 `/cart/` 頁**：無錯、頁首按鈕正常。

- **1.34**：英文首頁 `?l=english`、日文首頁 `?l=japanese`、英文／簡中新版願望單都出現「我的家庭库 15430」按鈕（英文選單 aria 為 `Store menu`、日文 `ストアメニュー`）；按鈕 anchor／svg／count 的 Computed color 皆 `rgb(255,255,255)`，hover 後不變。購買動態對話框在 946px 視窗實測 906px 寬、表格 868×638、無水平滾動；預設 148 列（86 綠色）、「全部」15,430 列、搜尋正常。

**未驗證 / 限制**：此帳號目前的首頁、搜尋、詳情頁仍是舊商店版，所以新版 React 的首頁/搜尋/詳情頁標記選擇器（若之後全面改版）還沒對應；新版願望單與新版購物車已支援（1.37–1.38 進一步區分本人已擁有與家庭共享）。舊版願望單（`#wishlist_ctn`）因帳號已切新版而沒實測，但邏輯保留。

- **1.35**：購物車 3 個 bundle 的展開比對與三列高亮（2/2、1/2、1/2）皆實測通過（見上方 1.35 更新）；中文／英文的移除字樣 fallback 已具備。
- **1.37–1.38**：ego lite 登入帳號／sandbox 模擬實測：Mina + Titan Souls `家庭库已有 1/2`（本人 Titan Souls 排除、家庭 挖掘者米娜），另兩個 bundle `已拥有 1/2` 不列高亮；穩定後 2.6 秒徽章 DOM 變動 0；徽章與「包含」文字無重疊（8px gap）。

## 安裝

1. Tampermonkey 若已安裝舊「Steam 家庭库已有游戏标记」，直接開本資料夾的 `.user.js` 按「更新/重新安裝」覆蓋（同 `@name` + `@namespace`）；若怕混淆，先停用舊項目。
2. 開 `https://store.steampowered.com/?cc=tw` 右上應出現「我的家庭库 <數字>」。
3. 願望單（新版）與首頁/搜尋/詳情頁（舊版）都應顯示標記。

## 原腳本與致謝

- 原作：**Cliencer Goge (Cliencer)** — [Steam 家庭库已有游戏标记 (GreasyFork #491817)](https://greasyfork.org/zh-CN/scripts/491817)（[GreasyFork 個人頁](https://greasyfork.org/zh-CN/users/1218751-cliencer)、[其樂原帖](https://keylol.com/t943303-1-1)），GPLv3。
- 內嵌 Chart.js 4.4.2（MIT）。
- 1.33–1.35 修補：Hermes Agent；repo：[github.com/ycmm52/tampermonkey-scripts](https://github.com/ycmm52/tampermonkey-scripts)。
