# Steam Economy Enhancer Upgraded (TinyKiecoo) — 7.10.0 TWD 修正版

原始腳本：GreasyFork [#607638 Steam Economy Enhancer Upgraded](https://greasyfork.org/zh-TW/scripts/607638-steam-economy-enhancer-upgraded) v7.9.2，作者 **TinyKiecoo**，MIT。原腳本是 **Nuklon** 的 [Steam Economy Enhancer](https://github.com/Nuklon/Steam-Economy-Enhancer) 的 fork（沿用 MIT，原版授權宣告保留在檔案內）。

本版 7.10.0 是針對 **台灣 TWD（以及 2025-12 Steam 新制「整數單位」貨幣）** 的修正版：原版在 TWD 錢包下，預設價格範圍會讓價格檢查全部失敗、庫存頁快速販售會產生 NT$6.99 這類不可上架的價格，舊流程的費用換算也不符 Steam 實際規則。

- 安裝檔：`steam-economy-enhancer-upgraded.user.js`
- 相對原版的 diff：`patch.diff`；原版備份：`original/Steam-Economy-Enhancer-Upgraded-7.9.2.user.js`
- 自動化測試：repo 根目錄 `npm test`（新增 `tests/steam-economy-enhancer-twd.test.mjs`）

## 7.10.0 修正內容

Steam 2025-12 市場新制：TWD、JPY、IDR、UAH、CLP、COP、KZT、UYU 以「1 個整數單位」為價格步進、費用 **四捨五入（half-up）到整數單位**；CRC=5、KRW=10、VND=500；其他貨幣仍是 0.01 步進、費用向下截斷。TWD 的錢包參數（實測）：`wallet_currency=30`、`wallet_fee_minimum=100`、`wallet_market_minimum=100`、`wallet_currency_increment=100`、`.05/.10` 費率。

1. **預設價格上下限依錢包幣別縮放**（`getSettingWithDefault` + `CURRENCY_ROUND_UNITS`）
   - `settingDefaults` 原本是 USD 尺度（normal 0.05–2.50、foil 0.15–10、misc 0.05–10、min-list 0.03）；TWD 最低上架是 NT$3（賣家收 NT$1 + 2 個 NT$1 最低費用），所以預設全部被判定「低於下限」→ 47 筆全部 `No valid price within configured limits; skipped`。
   - 現在未儲存的價格類設定會乘以錢包步進（TWD ×100 → normal 5–250、foil 15–1000、misc 5–1000、min-list 3；USD 仍 ×1 不變）；已儲存的使用者設定優先、不覆蓋。
   - 新市場路徑在 seed 的錢包幣別與 `QueryUserBillingInfo` 回來時、舊庫存路徑在 `GetCurrencyCode` 後，都會呼叫 `setWalletCurrency()` 更新步進與縮放。
2. **舊流程（庫存頁／大量販售）費用改按錢包步進四捨五入**
   - `CalculateAmountToSendForDesiredReceivedAmount` 原本用 `Math.round` 在「分」級別取整，TWD 會算出 NT$25 → 買家付 28.75、NT$30 → 34.5、NT$50 → 57.5，且換算出的賣家價會是 2522 這種非整數 TWD（無法上架）。
   - 改用 `seeFeeAmounts()`：費用先除以錢包步進（TWD=100）四捨五入再乘回，最低費用維持 `wallet_fee_minimum`。TWD 的 [3,4,5,10,20,22,23,25,26,29,30,33,50,100] → 買家付 [5,6,7,12,23,25,26,29,30,33,35,38,58,115]，與 Steam 賣出對話框實測完全一致；USD/其他分幣種仍向下截斷（原行為）。
3. **賣價與買價對齊步進**
   - `getPriceBeforeFees()`：賣家價 `floor` 到步進（最低一個步進）；`getPriceIncludingFees()`：先把賣家價 `round` 到步進再算買家價；快速販售自訂輸入也先對齊步進。TWD 不會再出現 NT$25.22 之類的價格。
   - 新市場 `listingQuote()` 的費用改用共用的 `seeRoundFeeToStep()`：整數單位貨幣 half-up、其他貨幣 floor（修正原版對 USD 等分幣種一律 half-up 的偏差；TWD 結果不變）。
4. **庫存頁快速販售按鈕不再降 0.01**
   - 原本「最低賣單 − 1」：TWD 最低賣單 NT$7 → 產生 `NT$6.99` 按鈕（NT$6.99 不是 TWD 可上架步進）。現在改降 **一個錢包步進**（TWD 降 NT$1、USD 仍降 1 美分），且人選價必須 ≥ `wallet_market_minimum + 2 × wallet_fee_minimum`（TWD NT$3）才產生；輸入框初始值/step 也依步進（TWD：`7`、`step=1`；USD：`7.00`、`step=0.01`）。
5. 小修：新市場搜尋索引的數字文字改依步進顯示小數（TWD 用整數，不再用 `/100` 的 `3.00` 當 NT$3）。
6. 版號 `7.9.2` → `7.10.0`；移除 upstream `@downloadURL` / `@updateURL`（避免被 GreasyFork 舊版覆蓋）；`@namespace` 保留 `https://github.com/TinyKiecoo`，所以 Tampermonkey 會把本版視為原腳本的更新、直接覆蓋同一條目。

## 驗證（ego lite、已登入 TWD 帳號 ycmm、真實 Steam 市場）

- **修正前重現**：預設設定下 47 筆在售物品全部 `Price unavailable: No valid price within configured limits; skipped`／`Some prices could not be checked.`；把 normal 改成 3–30 才通過（33 underpriced、14 fair）。
- **修正後（7.10.0）**：清除先前測試存下的 `SETTING_*` 後，預設自動變成 TWD 尺度（設定對話框顯示 5/250、15/1000、5/1000、min-list 3）；不用改任何設定，價格檢查直接跑完 39 組：`Price check complete`（44 underpriced、3 fair，0 筆失敗）。
- **費用對照 Valve**：Steam 原生賣出對話框（Kingdom: Classic Booster Pack）「You receive → Buyer pays」：3→5、4→6、5→7、10→12、20→23、22→25、23→26、25→29、26→30、29→33、30→35、33→38、50→58、100→115；修正後換算全部一致。
- **庫存頁快速販售**（Kingdom: Classic Booster Pack，最低賣單 NT$7）：修正前按鈕 `NT$ 6`／`NT$ 6.99`／`NT$ 7`、輸入框 `7.00` step `0.01`；修正後 `NT$ 6`／`NT$ 7`、輸入框 `7` step `1`，訂單簿表格（賣 NT$7/8/9、買 NT$6/5/4/3）不變。
- **新市場重定價預覽**（Goblin Pig Rider，賣家收 NT$3）：Calculated price NT$5、New ask NT$5、You receive NT$3（3→5 與 Valve 一致）；只開預覽、未按 Apply。
- **訂單簿展開**（物品頁）：仍正常顯示 `NT$ 8 1`、`NT$ 12 1`，無小數、NT$ 格式正確。
- 整個驗證過程沒有送出任何刊登、改價或取消；active listings 維持 47 筆。

**注意**：如果你（或原版）之前已在該瀏覽器存過價格上下限（localStorage `SETTING_*`），那些舊的已存值會優先於新預設、不會自動縮放；到設定裡改成 TWD 合理值，或清除 `SETTING_*` 讓新的幣別預設生效即可。

## 安裝

1. 若已安裝原版 Steam Economy Enhancer Upgraded（同 `@name` + 同 `@namespace`），用 Chrome 開 `http://127.0.0.1:8123/steam-economy-enhancer-upgraded/steam-economy-enhancer-upgraded.user.js`（先在 repo 根目錄 `python3 -m http.server 8123 --bind 127.0.0.1`），Tampermonkey 會顯示更新頁，按「更新」直接覆蓋成 7.10.0。
2. 開 Steam 市場首頁：頁首出現 `⬖ Steam-Economy-Enhancer-Upgraded`；TWD 帳號的價格檢查應在預設值下直接跑完。
3. 庫存頁選一個可上架物品：快速販售按鈕應為整數 NT$（例如 NT$6／NT$7），不會再有 NT$6.99。

## 原腳本與致謝

- 原作：**TinyKiecoo** — [Steam Economy Enhancer Upgraded (GreasyFork #607638)](https://greasyfork.org/zh-TW/scripts/607638-steam-economy-enhancer-upgraded)（[GreasyFork 個人頁](https://greasyfork.org/users/795581-tinykiecoo)、[GitHub](https://github.com/TinyKiecoo/Steam-Economy-Enhancer-Upgraded)），MIT。
- 上游原作：**Nuklon** — [Steam Economy Enhancer](https://github.com/Nuklon/Steam-Economy-Enhancer)（[GitHub](https://github.com/Nuklon)），MIT（2016 原版，版權宣告保留在腳本與 `original/` 內）。
- 7.10.0 TWD 修正：Hermes Agent；repo：[github.com/ycmm52/tampermonkey-scripts](https://github.com/ycmm52/tampermonkey-scripts)。
