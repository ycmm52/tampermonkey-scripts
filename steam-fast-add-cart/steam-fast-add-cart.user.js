// ==UserScript==
// @name:zh-CN      Steam快速添加购物车 (修正版)
// @name            Fast_Add_Cart (Patched)
// @namespace       https://blog.chrxw.com/fac-patch
// @supportURL      https://blog.chrxw.com/scripts.html
// @contributionURL https://afdian.com/@chr233
// @version         5.9
// @description:zh-CN  超级方便的添加购物车体验, 不用跳转商店页, 附带导入导出购物车与观察清单功能. 已适配 2026-12 新版 Steam 商店. 附购物车折扣到期时间、SteamDB 链接与 Steam 史低显示.
// @description     Add to cart without redirect to cart page, also provide import/export cart and watchlist features. Patched for the 2026-12 Steam store update. Shows discount expiry, SteamDB links and Steam all-time low for cart items.
// @author          Chr_
// @match           https://store.steampowered.com/*
// @match           https://steamcommunity.com/*
// @match           https://checkout.steampowered.com/*
// @license         AGPL-3.0
// @icon            https://blog.chrxw.com/favicon.ico
// @grant           GM_addStyle
// @grant           GM_setClipboard
// @grant           GM_setValue
// @grant           GM_getValue
// @grant           GM_registerMenuCommand
// @grant           unsafeWindow
// @grant           GM_xmlhttpRequest
// @connect         isthereanydeal.com
// @connect         api.isthereanydeal.com
// @require         https://cdn.jsdelivr.net/npm/sweetalert2@11/dist/sweetalert2.all.min.js
// ==/UserScript==

(async () => {
    "use strict";

    // 多语言
    const LANG = {
        ZH: {
            langName: "中文",
            changeLang: "修改插件语言",
            facInputBoxPlaceHolder:
                "一行一条, 自动忽略【#】后面的内容, 支持的格式如下: (自动保存)",
            storeLink: "商店链接",
            steamDBLink: "DB链接",
            import: "导入",
            importDesc: "从文本框批量添加购物车(从上到下导入)",
            importDesc2: "当前页面无法导入购物车",
            export: "导出",
            exportDesc: "将购物车内容导出至文本框",
            exportConfirm: "输入框中含有内容, 请选择操作?",
            exportConfirmReplace: "覆盖原有内容",
            exportConfirmAppend: "添加到最后",
            copy: "复制",
            copyDesc: "复制文本框中的内容",
            copyDone: "复制到剪贴板成功",
            reset: "清除",
            resetDesc: "清除文本框和已保存的数据",
            resetConfirm: "您确定要清除文本框和已保存的数据吗？",
            history: "历史",
            historyDesc: "查看购物车历史记录",
            reload: "刷新",
            reloadDesc: "重新读取保存的购物车内容",
            reloadConfirm: "您确定要重新读取保存的购物车数据吗？",
            goBack: "返回",
            goBackDesc: "返回你当前的购物车",
            clear: "清空购物车",
            clearDesc: "清空购物车",
            clearConfirm: "您确定要移除所有您购物车中的物品吗？",
            help: "帮助",
            helpDesc: "显示帮助",
            helpTitle: "插件版本",
            formatError: "格式有误",
            chooseSub: "请选择SUB",
            operation: "操作中……",
            operationDone: "操作完成",
            addCart: "添加购物车",
            addCartTips: "添加到购物车……",
            addCartErrorSubNotFount: "未识别到SubID",
            noSubDesc: "可能尚未发行或者是免费游戏",
            inCart: "在购物车中",
            importingTitle: "正在导入购物车……",
            add: "添加",
            toCart: "到购物车",
            tips: "提示",
            ok: "确认",
            no: "否",
            fetchingSubs: "读取可用SUB",
            noSubFound: "未找到可用SUB",
            networkError: "网络错误",
            addCartSuccess: "添加购物车成功",
            addCartError: "添加购物车失败",
            networkRequestError: "网络请求失败",
            unknownError: "未知错误",
            unrecognizedResult: "返回了未知结果",
            batchExtract: "批量提取",
            batchExtractDone: "批量提取完成",
            batchDesc: "AppID已提取, 可以在购物车页批量导入",
            onlyOnsale: " 仅打折",
            onlyOnsaleDesc: "勾选后批量导入时仅导入正在打折的游戏.",
            onlyOnsaleDesc2: "勾选后批量导出时仅导出正在打折的游戏.",
            notOnSale: "尚未打折, 跳过",
            showUserCountry: "显示账号区域",
            yes: "是",
            skipGiftee: "暂不设置送礼对象",
            watchTab: "观察清单",
            watchAdd: "☆ 观察",
            watchAddTitle: "从购物车移入观察清单",
            watchToCart: "→ 购物车",
            watchToCartTitle: "加入购物车并从观察清单移除",
            watchAllToCart: "全部 → 购物车",
            watchAllFromCart: "购物车全部 → 观察清单",
            watchExport: "导出",
            watchImport: "导入",
            watchClear: "清空",
            watchEmpty: "观察清单是空的。在购物车商品旁点「☆ 观察」，或把购物车全部移入。",
            watchNeedLogin: "无法读取账号购物车（可能未登录或会话已失效），请登录后刷新页面。",
            watchImportDone: "导入观察清单",
            watchMovedTitle: "已移入观察清单",
            watchRestoredTitle: "已加入购物车",
            watchToCartFailed: "加入购物车失败（购买项可能已失效）",
            watchNoOption: "找不到可购买项",
            watchNotInCart: "购物车中没有这一项",
            watchSummary: (a, d, b, c) =>
                `新增 ${a} 项` +
                (d ? `，已在清单/重复 ${d} 项` : "") +
                (c ? `，已在购物车（已从清单移除） ${c} 项` : "") +
                (b ? `，无法识别 ${b} 行` : ""),
            watchFailures: "以下项目未处理成功：",
            watchPlaceholder: "一行一条，支持商店链接 / steamdb 链接 / app/123 / sub/123 / bundle/123 / a/123 / s/123 / b/123 / 纯数字 AppID；# 后面可写备注。",
            cartTab: "购物车",
            selectAll: "全选",
            watchSelected: (n) => `观察已选 (${n})`,
            toCartSelected: (n) => `选中 → 购物车 (${n})`,
            cartLoading: "读取购物车…",
            moreTools: "批量工具（导入 / 导出 / 送礼 / 清空购物车）",
            buySelected: (n) => `只买所选 (${n})`,
            buySelectedTitle: "只购买勾选的 1 项：其余项目先从购物车移除，购买完成（或回到购物车）后自动加回",
            buyOnlyOne: "请只勾选 1 项后再按「只买所选」",
            buyNoOthers: "购物车里只有这一项，直接结账即可",
            buyConfirmTitle: "只买所选的这一项？",
            buyConfirmText: (name, n) => `「${name}」会单独进入结账；其余 ${n} 项会先从购物车移除，购买完成后自动加回。`,
            buyConfirmOk: "前往付款",
            buyIsolating: "正在把其余项目移出购物车……",
            buyIsolateFail: "移出其余项目失败",
            buyRestored: (n) => `已把其余 ${n} 项加回购物车`,
            buyRestoreFail: (why) => `其余项目加回失败：${why}`,
            buyReceiptDone: (n) => `购买完成，正在把其余 ${n} 项加回购物车……`,
            buyGoCart: "立即返回购物车"
        },
        EN: {
            langName: "English",
            changeLang: "Change plugin language",
            facInputBoxPlaceHolder:
                "One line one item, ignore the content after #, support format: (auto save)",
            storeLink: "Store link",
            steamDBLink: "DB link",
            import: "Import",
            importDesc: "Batch add cart from textbox (from top to bottom)",
            importDesc2: "Current page can't import cart",
            export: "Export",
            exportDesc: "Export cart content to textbox",
            exportConfirm: "Textbox contains content, please choose operation?",
            exportConfirmReplace: "Replace original content",
            exportConfirmAppend: "Append to the end",
            copy: "Copy",
            copyDesc: "Copy textbox content",
            copyDone: "Copy to clipboard success",
            reset: "Reset",
            resetDesc: "Clear textbox and saved data",
            resetConfirm: "Are you sure to clear textbox and saved cart data?",
            history: "History",
            historyDesc: "View cart history",
            reload: "Reload",
            reloadDesc: "Reload saved cart date",
            reloadConfirm: "Are you sure to reload saved cart data?",
            goBack: "Back",
            goBackDesc: "Back to your cart",
            clear: "Clear",
            clearDesc: "Clear cart",
            clearConfirm: "Are you sure to remove all items in your cart?",
            help: "Help",
            helpDesc: "Show help",
            helpTitle: "Plugin Version",
            formatError: "Format error",
            chooseSub: "Please choose SUB",
            operation: "Operation in progress……",
            operationDone: "Operation done",
            addCart: "Add cart",
            addCartTips: "Adding to cart……",
            addCartErrorSubNotFount: "Unrecognized SubID",
            noSubDesc: "Maybe not released or free game",
            inCart: "In cart",
            importingTitle: "Importing cart……",
            add: "Add",
            toCart: "To cart",
            tips: "Tips",
            ok: "OK",
            no: "No",
            fetchingSubs: "Fetching available SUB",
            noSubFound: "No available SUB",
            networkError: "Network error",
            addCartSuccess: "Add cart success",
            addCartError: "Add cart failed",
            networkRequestError: "Network request failed",
            unknownError: "Unknown error",
            unrecognizedResult: "Returned unrecognized result",
            batchExtract: "Extract Items",
            batchExtractDone: "Batch Extract Done",
            batchDesc: "AppID list now saved, goto cart page to use batch import.",
            onlyOnsale: " Only on sale",
            onlyOnsaleDesc:
                "If checked, script will ignore games that is not on sale when import cart.",
            onlyOnsaleDesc2:
                "If checked, script will ignore games that is not on sale when export cart.",
            notOnSale: "Not on sale, skip",
            showUserCountry: "Show user country",
            yes: "Yes",
            skipGiftee: "Skip giftee setting",
            watchTab: "Watchlist",
            watchAdd: "☆ Watch",
            watchAddTitle: "Move from cart to watchlist",
            watchToCart: "→ Cart",
            watchToCartTitle: "Add to cart and remove from watchlist",
            watchAllToCart: "All → Cart",
            watchAllFromCart: "All cart → Watchlist",
            watchExport: "Export",
            watchImport: "Import",
            watchClear: "Clear",
            watchEmpty: "Watchlist is empty. Click ☆ Watch on a cart item, or move the whole cart in.",
            watchNeedLogin: "Cannot read the account cart (not logged in or session expired). Please sign in and reload.",
            watchImportDone: "Import watchlist",
            watchMovedTitle: "Moved to watchlist",
            watchRestoredTitle: "Added to cart",
            watchToCartFailed: "Failed to add to cart (purchase option may be unavailable)",
            watchNoOption: "No purchasable option found",
            watchNotInCart: "Item is not in the cart",
            watchSummary: (a, d, b, c) =>
                `Added ${a}` +
                (d ? `, ${d} already present/duplicate` : "") +
                (c ? `, ${c} already in cart (removed from watchlist)` : "") +
                (b ? `, ${b} unreadable line(s)` : ""),
            watchFailures: "The following items could not be processed:",
            watchPlaceholder: "One entry per line. Store links / steamdb links / app/123 / sub/123 / bundle/123 / a/123 / s/123 / b/123 / bare AppID; text after # is a comment.",
            cartTab: "Cart",
            selectAll: "Select all",
            watchSelected: (n) => `Watch selected (${n})`,
            toCartSelected: (n) => `Move selected → Cart (${n})`,
            cartLoading: "Loading cart…",
            moreTools: "Batch tools (import / export / gift / clear cart)",
            buySelected: (n) => `Buy selected (${n})`,
            buySelectedTitle: "Buy only the 1 checked item: other items are removed from the cart first and added back after the purchase finishes",
            buyOnlyOne: "Select exactly 1 item before pressing Buy selected",
            buyNoOthers: "This is the only item in the cart — just check out normally",
            buyConfirmTitle: "Buy only the selected item?",
            buyConfirmText: (name, n) => `"${name}" will go to checkout alone; the other ${n} item(s) will be removed from the cart first and added back after the purchase.`,
            buyConfirmOk: "Continue to payment",
            buyIsolating: "Removing the other items from the cart…",
            buyIsolateFail: "Failed to remove the other items",
            buyRestored: (n) => `Added the other ${n} item(s) back to the cart`,
            buyRestoreFail: (why) => `Failed to add the other items back: ${why}`,
            buyReceiptDone: (n) => `Purchase complete — adding the other ${n} item(s) back to the cart…`,
            buyGoCart: "Go to cart now"
        },
    };

    // 判断语言
    let language = GM_getValue("lang", "ZH");
    if (!language in LANG) {
        language = "ZH";
        GM_setValue("lang", language);
    }
    // 获取翻译文本
    const t = (key) => LANG[language][key] || key;

    const showUserCountry = GM_getValue("show_user_country", false);

    {
        // 自动弹出提示
        const languageTips = GM_getValue("languageTips", true);
        if (languageTips && language === "ZH") {
            if (!document.querySelector("html").lang.startsWith("zh")) {
                Swal.fire({
                    title: "Tips",
                    theme: 'auto',
                    icon: 'question',
                    showCancelButton: true,
                    confirmButtonText: "Using English",
                    cancelButtonText: "使用中文",
                }).then(({ isConfirmed, isDenied, isDismissed, value: text }) => {

                    if (isConfirmed) {
                        GM_setValue("lang", "EN");
                        GM_setValue("languageTips", false);
                        window.location.reload();
                    }
                    if (isDenied) {
                        showAlert(
                            "",
                            "You can switch the plugin's language using TamperMonkey's menu."
                        );
                        GM_setValue("languageTips", false);
                    }
                });

                // SteamFacade.showConfirmDialog(
                //     "tips",
                //     "Fast add cart now support English, switch?",
                //     "Using English",
                //     "Don't show again"
                // )
                //     .done(() => {
                //         GM_setValue("lang", "EN");
                //         GM_setValue("languageTips", false);
                //         window.location.reload();
                //     })
                //     .fail((bool) => {
                //         if (bool) {
                //             showAlert(
                //                 "",
                //                 "You can switch the plugin's language using TamperMonkey's menu."
                //             );
                //             GM_setValue("languageTips", false);
                //         }
                //     });
            }
        }
        //注册菜单
        GM_registerMenuCommand(`${t("changeLang")} (${t("langName")})`, () => {
            switch (language) {
                case "EN":
                    language = "ZH";
                    break;
                case "ZH":
                    language = "EN";
                    break;
            }
            GM_setValue("lang", language);
            window.location.reload();
        });

        GM_registerMenuCommand(
            `${t("showUserCountry")} (${t(showUserCountry ? "yes" : "no")})`,
            () => {
                GM_setValue("show_user_country", !showUserCountry);
                window.location.reload();
            }
        );
    }

    let storeLanguage = null;
    let userCountry = null;
    let languageCode = null;

    // 获取商店语言和区域 (2026-12 新版商店已移除 webapi_token, 改为同源 cookie + um 网关)
    {
        const uw = typeof unsafeWindow !== "undefined" ? unsafeWindow : window;

        const pickCfg = (cfg) => {
            if (!cfg) return;
            if (!storeLanguage && cfg.LANGUAGE) storeLanguage = String(cfg.LANGUAGE);
            if (!userCountry && cfg.COUNTRY && /^[A-Za-z]{2}$/.test(cfg.COUNTRY)) {
                userCountry = String(cfg.COUNTRY).toUpperCase();
            }
            if (languageCode == null && cfg.ELANGUAGE != null) languageCode = cfg.ELANGUAGE;
        };

        // 1) 旧版商店页面: #application_config
        const eleConfig = document.querySelector("#application_config");
        if (eleConfig) {
            try {
                pickCfg(JSON.parse(eleConfig.getAttribute("data-config") ?? "{}"));
            } catch (e) {}
        }

        // 2) 新版页面: 页面全局 Config / SSR.loaderData
        try {
            pickCfg(uw.Config);
            if (!storeLanguage || !userCountry) {
                const ld = uw.SSR?.loaderData;
                if (ld && ld.length) {
                    const first = typeof ld[0] === "string" ? JSON.parse(ld[0]) : ld[0];
                    const sb = first?.storeBrowseContext;
                    if (sb) pickCfg({ LANGUAGE: sb.language, COUNTRY: sb.country_code });
                }
            }
        } catch (e) {}

        // 3) 新版 SSR 数据脚本 (#valve-ssr-data, hydration 后可能已被移除)
        try {
            const el = document.getElementById("valve-ssr-data");
            if (el) {
                const data = JSON.parse(el.textContent);
                pickCfg(data.Config);
                if (!userCountry && data.UserConfig?.country_code) {
                    pickCfg({ COUNTRY: data.UserConfig.country_code });
                }
            }
        } catch (e) {}

        // 4) cookie / html lang 兜底
        try {
            if (!userCountry) {
                const cc = document.cookie.match(/(?:^|;\s*)steamCountry=([^;]*)/);
                if (cc) {
                    const code = decodeURIComponent(cc[1]).split("|")[0].trim().toUpperCase();
                    if (/^[A-Z]{2}$/.test(code)) userCountry = code;
                }
            }
            if (!storeLanguage) {
                const lang = document.cookie.match(/(?:^|;\s*)Steam_Language=([^;]*)/);
                if (lang) storeLanguage = decodeURIComponent(lang[1]).toLowerCase();
            }
            if (!storeLanguage) {
                const hl = (document.documentElement.lang || "").toLowerCase();
                const map = {
                    zh: "schinese", "zh-cn": "schinese", "zh-sg": "schinese",
                    "zh-tw": "tchinese", "zh-hk": "tchinese",
                    en: "english", "en-us": "english", "en-gb": "english",
                    ja: "japanese", ko: "korean", ru: "russian", de: "german",
                    fr: "french", es: "spanish", "pt-br": "brazilian", pl: "polish",
                    tr: "turkish", th: "thai", vi: "vietnamese", uk: "ukrainian",
                };
                storeLanguage = map[hl] || "english";
            }
        } catch (e) {}

        if (!storeLanguage) storeLanguage = "english";
    }

    const G_Objs = { cartSel: new Set(), watchSel: new Set() };

    /* ==================== FAC_CORE_START (pure watchlist logic; tests extract this block) ==================== */
    function watchKindOf(raw) {
        const k = String(raw == null ? "" : raw).trim().toLowerCase();
        if (k === "sub" || k === "package" || k === "s") return "sub";
        if (k === "bundle" || k === "b") return "bundle";
        if (k === "app" || k === "a") return "app";
        return "";
    }

    function watchKeyOf(kind, id) {
        const k = watchKindOf(kind);
        const n = Number(id);
        if (!k || !Number.isFinite(n) || n <= 0) return "";
        return k + "/" + n;
    }

    function watchStoreUrl(kind, id) {
        const k = watchKindOf(kind);
        if (!k || !Number(id)) return "";
        const seg = k === "sub" ? "sub" : k === "bundle" ? "bundle" : "app";
        return "https://store.steampowered.com/" + seg + "/" + Number(id) + "/";
    }

    // One line -> { kind, id, key, name } or null. Accepts store/steamdb URLs, app/123, a/123, sub/123, s/123,
    // bundle/123, b/123, and bare numeric AppIDs. Text after # is a comment (name before price markers).
    function parseWatchSpec(line) {
        const raw = String(line == null ? "" : line);
        const hash = raw.indexOf("#");
        const body = (hash === -1 ? raw : raw.slice(0, hash)).trim();
        if (!body) return null;

        let name = "";
        if (hash !== -1) {
            name = raw.slice(hash + 1).split(/💳|🔖|⏳/)[0].replace(/\s+/g, " ").trim();
        }

        let kind = "";
        let id = 0;
        let m = body.match(/\/(app|bundle|sub)\/(\d+)/i);
        if (m) {
            kind = watchKindOf(m[1]);
            id = Number(m[2]);
        } else if ((m = body.match(/(?:^|[^a-z0-9])(app|bundle|sub)\/(\d+)(?:[^0-9]|$)/i))) {
            kind = watchKindOf(m[1]);
            id = Number(m[2]);
        } else if ((m = body.match(/(?:^|[^a-z0-9])(a|s|b)\/(\d+)(?:[^0-9]|$)/i))) {
            kind = watchKindOf(m[1]);
            id = Number(m[2]);
        } else if ((m = body.match(/^\s*(\d+)(?:\s|$)/))) {
            kind = "app";
            id = Number(m[1]);
        }
        if (!kind || !Number.isFinite(id) || id <= 0) return null;
        return { kind: kind, id: id, key: watchKeyOf(kind, id), name: name };
    }

    function normalizeWatchItem(raw) {
        if (!raw || typeof raw !== "object") return null;
        let kind = watchKindOf(raw.kind);
        let id = raw.id;
        if (!kind) {
            if (raw.bundleid) { kind = "bundle"; id = raw.bundleid; }
            else if (raw.packageid) { kind = "sub"; id = raw.packageid; }
            else if (raw.appid) { kind = "app"; id = raw.appid; }
        }
        if (!kind) return null;
        id = Number(id != null ? id : (kind === "bundle" ? raw.bundleid : kind === "sub" ? raw.packageid : raw.appid));
        if (!Number.isFinite(id) || id <= 0) return null;

        const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
        const str = (v) => String(v == null ? "" : v);
        const low = raw.low && typeof raw.low === "object"
            ? {
                lowCents: num(raw.low.lowCents),
                nowCents: num(raw.low.nowCents),
                cur: str(raw.low.cur),
                at: num(raw.low.at),
                none: raw.low.none === true ? true : undefined,
            }
            : null;

        return {
            key: watchKeyOf(kind, id),
            kind: kind,
            id: id,
            name: str(raw.name != null ? raw.name : (raw.displayName != null ? raw.displayName : raw.targetName)),
            storePath: str(raw.storePath),
            appid: raw.appid != null && kind !== "app" ? str(raw.appid) : "",
            included: Array.isArray(raw.included) ? raw.included.map(String) : [],
            pct: num(raw.pct),
            endTs: num(raw.endTs),
            priceCents: num(raw.priceCents),
            priceText: str(raw.priceText),
            pricePrefix: str(raw.pricePrefix),
            originalText: str(raw.originalText),
            low: low,
            addedAt: num(raw.addedAt),
            source: str(raw.source),
            lastError: raw.lastError ? str(raw.lastError) : null,
        };
    }

    function normalizeWatchlist(raw) {
        let list = raw;
        if (typeof raw === "string") {
            try { list = JSON.parse(raw || "[]"); } catch (e) { list = []; }
        }
        if (list && !Array.isArray(list) && Array.isArray(list.items)) list = list.items;
        if (!Array.isArray(list)) return [];
        const out = [];
        const seen = new Set();
        for (const r of list) {
            const it = normalizeWatchItem(r);
            if (!it || seen.has(it.key)) continue;
            seen.add(it.key);
            out.push(it);
        }
        return out;
    }

    function watchItemFromDeal(deal, now) {
        if (!deal || typeof deal !== "object") return null;
        return normalizeWatchItem({
            kind: deal.kind,
            id: deal.id != null ? deal.id : (deal.bundleid || deal.packageid),
            bundleid: deal.kind === "bundle" ? (deal.bundleid != null ? deal.bundleid : deal.id) : null,
            packageid: deal.kind === "sub" ? (deal.packageid != null ? deal.packageid : deal.id) : null,
            name: deal.name,
            storePath: deal.storePath,
            appid: deal.appid,
            included: deal.included,
            pct: deal.pct,
            endTs: deal.endTs,
            priceCents: deal.priceCents,
            priceText: deal.priceText,
            pricePrefix: deal.pricePrefix,
            originalText: deal.originalText,
            low: deal.low,
            addedAt: now != null ? now : Date.now(),
            source: "cart",
        });
    }

    function watchItemFromSpec(spec, now) {
        if (!spec) return null;
        return normalizeWatchItem({
            kind: spec.kind,
            id: spec.id,
            name: spec.name || "",
            addedAt: now != null ? now : Date.now(),
            source: spec.source || "import",
        });
    }

    // Merge incoming records into the current list without losing existing metadata or addedAt.
    // Returns { items, added: [keys], duplicates: [keys] }.
    function mergeWatchItems(current, adds) {
        const items = (current || []).slice();
        const added = [];
        const duplicates = [];
        for (const add of adds || []) {
            const norm = normalizeWatchItem(add);
            if (!norm) continue;
            const idx = items.findIndex((it) => it.key === norm.key);
            if (idx === -1) {
                items.push(norm);
                added.push(norm.key);
                continue;
            }
            const old = items[idx];
            const merged = Object.assign({}, old, norm);
            merged.addedAt = old.addedAt || norm.addedAt;
            if (!norm.name) merged.name = old.name;
            if (!norm.storePath) merged.storePath = old.storePath;
            if (!norm.priceText) merged.priceText = old.priceText;
            if (!norm.pct) merged.pct = old.pct;
            if (!norm.endTs) merged.endTs = old.endTs;
            if (!norm.low && old.low) merged.low = old.low;
            merged.lastError = norm.lastError || old.lastError || null;
            items[idx] = merged;
            duplicates.push(norm.key);
        }
        return { items: items, added: added, duplicates: duplicates };
    }

    function parseWatchlistText(text, existing) {
        const have = new Set((existing || []).map((it) => it.key || watchKeyOf(it.kind, it.id)));
        const seen = new Set();
        const adds = [];
        let duplicates = 0;
        let invalid = 0;
        const lines = String(text == null ? "" : text).split(/\r?\n/);
        for (const line of lines) {
            if (!String(line).trim()) continue;
            const spec = parseWatchSpec(line);
            if (!spec) {
                // comment-only lines are ignored; anything else is invalid input
                if (String(line).split("#")[0].trim()) invalid++;
                continue;
            }
            if (seen.has(spec.key)) { duplicates++; continue; }
            seen.add(spec.key);
            if (have.has(spec.key)) { duplicates++; continue; }
            adds.push({ kind: spec.kind, id: spec.id, key: spec.key, name: spec.name });
        }
        return { adds: adds, duplicates: duplicates, invalid: invalid };
    }

    function formatWatchlistLine(item) {
        const it = normalizeWatchItem(item);
        if (!it) return "";
        let s = it.key;
        if (it.name) s += " #" + String(it.name).replace(/\s+/g, " ").trim();
        if (it.priceText) s += " 💳 " + it.priceText;
        if (it.pct) s += " 🔖 " + it.pct;
        return s;
    }

    function formatWatchlistText(items) {
        return (items || []).map(formatWatchlistLine).filter(Boolean).join("\n");
    }

    function watchItemDisplayName(item) {
        return (item && (item.name || "")) || (item && item.key) || "";
    }

    // 购物车优先: 同一商品同时出现在观察清单和购物车里时, 以购物车为准 (清单那份要被移除).
    // sub/bundle 条目按 key 比对; app 条目被购物车项目的 appid / included_appids 覆盖也算重复.
    function watchItemInCart(item, deals) {
        const it = normalizeWatchItem(item);
        if (!it) return false;
        const id = String(it.id);
        for (const d of deals || []) {
            if (!d || typeof d !== "object") continue;
            if (d.key && d.key === it.key) return true;
            if (it.kind !== "app") continue;
            if (d.appid != null && String(d.appid) === id) return true;
            if (Array.isArray(d.included) && d.included.some((x) => String(x) === id)) return true;
        }
        return false;
    }

    // 从清单里移除已在购物车的条目. 返回 { items, removed: [keys] }; items 保留原对象, 不改输入.
    function pruneWatchItemsInCart(items, deals) {
        const out = { items: [], removed: [] };
        for (const it of items || []) {
            if (watchItemInCart(it, deals)) out.removed.push(it.key || watchKeyOf(it.kind, it.id));
            else out.items.push(it);
        }
        return out;
    }
    /* ==================== FAC_CORE_END ==================== */

    // 观察清单 (watchlist) 状态: 存在 GM storage, 与购物车互相搬运
    const WATCH_KEY = "fac_watchlist";
    const watchState = {
        items: normalizeWatchlist(GM_getValue(WATCH_KEY, "[]")),
    };
    function saveWatchlist() {
        try {
            GM_setValue(WATCH_KEY, JSON.stringify(watchState.items));
        } catch (e) {}
    }

    // 「只买所选」待恢复记录: 购买完成或回到购物车页后, 把其余项目加回购物车.
    const BUY_PENDING_KEY = "fac_buy_pending";
    function loadBuyPending() {
        try {
            const raw = GM_getValue(BUY_PENDING_KEY, "");
            const v = raw ? JSON.parse(raw) : null;
            return v && typeof v === "object" && v.key && Array.isArray(v.restore) ? v : null;
        } catch (e) {
            return null;
        }
    }
    function saveBuyPending(v) {
        try {
            GM_setValue(BUY_PENDING_KEY, v ? JSON.stringify(v) : "");
        } catch (e) {}
    }

    if (userCountry && showUserCountry) {
        const area = document.querySelector("#header_wallet_ctn");
        if (area) {
            const span = document.createElement("span");
            span.textContent = `[${userCountry}]`;
            area.appendChild(span);
        }
    }

    //初始化
    const pathname = window.location.pathname;
    if (pathname.startsWith("/cart")) {
        //购物车页

        function genBr() {
            return document.createElement("br");
        }
        function genBtn(text, title, onclick) {
            let btn = document.createElement("button");
            btn.textContent = text;
            btn.title = title;
            btn.className = "fac_cartbtns";
            btn.addEventListener("click", onclick);
            return btn;
        }
        function genSpan(text) {
            let span = document.createElement("span");
            span.textContent = text;
            return span;
        }
        function genTxt(value, placeholder) {
            const t = document.createElement("textarea");
            t.className = "fac_inputbox";
            t.placeholder = placeholder;
            t.value = value;
            return t;
        }
        function genChk(name, title, checked = false) {
            const l = document.createElement("label");
            const i = document.createElement("input");
            const s = genSpan(name);
            i.textContent = name;
            i.title = title;
            i.type = "checkbox";
            i.className = "fac_checkbox";
            i.checked = checked;
            l.title = title;
            l.appendChild(i);
            l.appendChild(s);
            return [l, i];
        }

        const savedCart = GM_getValue("fac_cart") ?? "";
        const placeHolder = [
            t("facInputBoxPlaceHolder"),
            `1. ${t("storeLink")}: https://store.steampowered.com/app/xxx`,
            `2. ${t("steamDBLink")}:  https://steamdb.info/app/xxx`,
            "3. appID:       xxx a/xxx app/xxx",
            "4. subID:       s/xxx sub/xxx",
            "5. bundleID:    b/xxx bundle/xxx",
        ].join("\n");

        const inputBox = genTxt(savedCart, placeHolder);

        function fitInputBox() {
            inputBox.style.height =
                Math.min(inputBox.value.split("\n").length * 20 + 20, 900).toString() +
                "px";
        }

        inputBox.addEventListener("input", fitInputBox);
        G_Objs.inputBox = inputBox;
        fitInputBox();

        const originResetBtn = document.querySelector("div.remove_ctn");
        if (originResetBtn != null) {
            originResetBtn.style.display = "none";
        }

        const [lblDiscount, chkDiscount] = genChk(
            t("onlyOnsale"),
            t("onlyOnsaleDesc"),
            GM_getValue("fac_discount") ?? false
        );
        G_Objs.chkDiscount = chkDiscount;

        const btnImport = genBtn(`${t("import")}`, t("importDesc"), async () => {
            inputBox.value = await importCart(inputBox.value, chkDiscount.checked);
        });

        const historyPage = pathname.search("history") !== -1;
        if (historyPage) {
            btnImport.disabled = true;
            btnImport.title = t("importDesc2");
        }

        const [lblDiscount2, chkDiscount2] = genChk(
            t("onlyOnsale"),
            t("onlyOnsaleDesc2"),
            GM_getValue("fac_discount2") ?? false
        );
        G_Objs.chkDiscount2 = chkDiscount2;

        const btnExport = genBtn(`${t("export")}`, t("exportDesc"), async () => {
            let currentValue = inputBox.value.trim();
            const now = new Date().toLocaleString();

            var data = await exportCart(chkDiscount2.checked);

            if (currentValue !== "") {
                // 进度框刚关闭, 稍等一下再弹确认框, 避免被关闭动画吞掉
                await new Promise((r) => setTimeout(r, 180));
                Swal.fire({
                    text: t("exportConfirm"),
                    theme: 'auto',
                    showCancelButton: true,
                    confirmButtonText: t("exportConfirmReplace"),
                    cancelButtonText: t("exportConfirmAppend"),
                }).then(({ isConfirmed, isDenied, isDismissed, value: text }) => {
                    if (isConfirmed) {
                        inputBox.value = `========【${now}】=========\n` + data;
                        fitInputBox();
                    }
                    else if (isDenied) {
                        inputBox.value =
                            currentValue + `\n========【${now}】=========\n` + data;
                        fitInputBox();
                    }
                });

                // SteamFacade.showConfirmDialog(
                //     "",
                //     t("exportConfirm"),
                //     t("exportConfirmReplace"),
                //     t("exportConfirmAppend")
                // )
                //     .done(() => {
                //         inputBox.value = `========【${now}】=========\n` + data;
                //         fitInputBox();
                //     })
                //     .fail((bool) => {
                //         if (bool) {
                //             inputBox.value =
                //                 currentValue + `\n========【${now}】=========\n` + data;
                //             fitInputBox();
                //         }
                //     });
            } else {
                inputBox.value = `========【${now}】=========\n` + data;
                fitInputBox();
            }
        });

        const btnConvertToGift = genBtn("转送礼", "将购物车项目转换为送礼", () => {
            editCart(true, false);
        });

        const btnConvertToSelf = genBtn(
            "转自用",
            "将购物车项目转换为为自己购买",
            () => {
                editCart(false, false);
            }
        );

        const btnCopy = genBtn(`📋${t("copy")}`, t("copyDesc"), () => {
            GM_setClipboard(inputBox.value, "text");
            showAlert(t("tips"), t("copyDone"), true);
        });
        const btnClear = genBtn(`🗑️${t("reset")}`, t("resetDesc"), () => {
            Swal.fire({
                text: t("resetConfirm"),
                theme: 'auto',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: t("yes"),
                cancelButtonText: t("no"),
            }).then(({ isConfirmed, isDenied, isDismissed }) => {
                if (isConfirmed) {
                    inputBox.value = "";
                    GM_setValue("fac_cart", "");
                    fitInputBox();
                }
            });

            // SteamFacade.showConfirmDialog("", t("resetConfirm"), t("ok"), t("no")).done(() => {
            //     inputBox.value = "";
            //     GM_setValue("fac_cart", "");
            //     fitInputBox();
            // });
        });
        const btnReload = genBtn(`🔃${t("reload")}`, t("reloadDesc"), () => {
            Swal.fire({
                text: t("reloadConfirm"),
                theme: 'auto',
                icon: 'question',
                showCancelButton: true,
                confirmButtonText: t("yes"),
                cancelButtonText: t("no"),
            }).then(({ isConfirmed, isDenied, isDismissed }) => {
                if (isConfirmed) {
                    const s = GM_getValue("fac_cart") ?? "";
                    inputBox.value = s;
                    fitInputBox();
                }
            });

            // SteamFacade.showConfirmDialog("", t("reloadConfirm"), t("ok"), t("no")).done(() => {
            //     const s = GM_getValue("fac_cart") ?? "";
            //     inputBox.value = s;
            //     fitInputBox();
            // });
        });
        const btnHistory = genBtn(`📜${t("history")}`, t("historyDesc"), () => {
            window.location.href =
                "https://help.steampowered.com/zh-cn/accountdata/ShoppingCartHistory";
        });
        const btnBack = genBtn(`↩️${t("goBack")}`, t("goBackDesc"), () => {
            window.location.href = "https://store.steampowered.com/cart/";
        });
        const btnForget = genBtn(`⚠️${t("clear")}`, t("clearDesc"), () => {
            Swal.fire({
                text: t("clearConfirm"),
                theme: 'auto',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: t("yes"),
                cancelButtonText: t("no"),
            }).then(({ isConfirmed, isDenied, isDismissed }) => {
                if (isConfirmed) {
                    deleteAccountCart()
                        .then(async () => {
                            // 接口 200 不代表真的清空了 (会话失效时会静默成功), 回读复核
                            const left = await getCartRaw();
                            if (left === null || left.length) {
                                showAlert(
                                    "清空未生效",
                                    "接口已返回, 但购物车仍无法确认清空。多为登录会话失效, 请重新登录商店后再试。",
                                    false
                                );
                            } else {
                                location.reload();
                            }
                        })
                        .catch((err) => {
                            console.error(err);
                            showAlert("出错", String(err), false);
                        });
                }
            });

            // SteamFacade.showConfirmDialog("", t("clearConfirm"), t("yes"), t("no")).done(() => {
            //     deleteAccountCart()
            //         .then(() => {
            //             location.reload();
            //         })
            //         .catch((err) => {
            //             console.error(err);
            //             showAlert("出错", err, false);
            //         });
            // });
        });
        const btnHelp = genBtn(`${t("help")}`, t("helpDesc"), () => {
            const {
                script: { version },
            } = GM_info;
            showHtmlAlert(
                `${t("helpTitle")} ${version}`,
                [
                    `<p>【🔼${t("import")}】${t("importDesc")}</p>`,
                    `<p>【✅${t("onlyOnsale")}】${t("onlyOnsaleDesc")}</p>`,
                    `<p>【🔽${t("export")}】${t("exportDesc")}</p>`,
                    `<p>【✅${t("onlyOnsale")}】${t("onlyOnsaleDesc2")}</p>`,
                    `<p>【📋${t("copy")}】${t("copyDesc")}</p>`,
                    `<p>【🗑️${t("reset")}】${t("resetDesc")}。</p>`,
                    `<p>【📜${t("history")}】${t("historyDesc")}</p>`,
                    `<p>【↩️${t("goBack")}】${t("goBackDesc")}</p>`,
                    `<p>【⚠️${t("clear")}】${t("clearDesc")}</p>`,
                    `<p>【🔣${t("help")}】${t("helpDesc")}</p>`,
                    `<p>【<a href="https://keylol.com/t747892-1-1" target="_blank">发布帖</a>】 【<a href="https://blog.chrxw.com/scripts.html" target="_blank">脚本反馈</a>】 【Developed by <a href="https://steamcommunity.com/id/Chr_" target="_blank">Chr_</a>】</p>`,
                ].join(""),
                true
            )
        });

        const btnArea = document.createElement("div");
        btnArea.appendChild(btnImport);
        // btnArea.appendChild(btnImport2);
        btnArea.appendChild(lblDiscount);
        btnArea.appendChild(genSpan(" | "));
        btnArea.appendChild(btnExport);
        btnArea.appendChild(lblDiscount2);
        btnArea.appendChild(genSpan(" | "));
        btnArea.appendChild(btnConvertToGift);
        btnArea.appendChild(btnConvertToSelf);
        btnArea.appendChild(btnHelp);

        const btnArea2 = document.createElement("div");
        btnArea2.appendChild(btnCopy);
        btnArea2.appendChild(btnClear);
        btnArea2.appendChild(btnReload);
        btnArea2.appendChild(genSpan(" | "));
        btnArea2.appendChild(historyPage ? btnBack : btnHistory);
        btnArea2.appendChild(genSpan(" | "));
        btnArea2.appendChild(btnForget);

        const fastAddCartPanel = document.createElement("div");
        fastAddCartPanel.className = "fac_panel";

        // 页签: 购物车 / 观察清单
        const tabBar = document.createElement("div");
        tabBar.className = "fac_tabs";
        const tabCart = document.createElement("button");
        tabCart.type = "button";
        tabCart.className = "fac_tab on";
        tabCart.dataset.tab = "cart";
        const cartN = document.createElement("b");
        cartN.className = "fac_cart-n";
        cartN.textContent = "0";
        tabCart.appendChild(document.createTextNode("🛒 " + t("cartTab") + " "));
        tabCart.appendChild(cartN);
        const tabWatch = document.createElement("button");
        tabWatch.type = "button";
        tabWatch.className = "fac_tab";
        tabWatch.dataset.tab = "watch";
        const watchN = document.createElement("b");
        watchN.className = "fac_watch-n";
        watchN.textContent = "0";
        tabWatch.appendChild(document.createTextNode("☆ " + t("watchTab") + " "));
        tabWatch.appendChild(watchN);
        tabBar.appendChild(tabCart);
        tabBar.appendChild(tabWatch);

        const mkPaneBtn = (act, handler) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "fac_smallbtn";
            b.dataset.act = act;
            b.addEventListener("click", () => handler(act));
            return b;
        };
        const mkSelectAll = (cls, onChange) => {
            const l = document.createElement("label");
            l.className = "fac_selall";
            const i = document.createElement("input");
            i.type = "checkbox";
            i.className = "fac_cb " + cls;
            i.addEventListener("change", () => onChange(i.checked));
            const s = document.createElement("span");
            s.textContent = t("selectAll");
            l.appendChild(i);
            l.appendChild(s);
            return l;
        };

        // ---- 购物车页签 (与观察清单相同的列表样式) ----
        const cartPane = document.createElement("div");
        cartPane.className = "fac_tabpane fac_tabpane-cart";

        const cartHead = document.createElement("div");
        cartHead.className = "fac_watch-head";
        const cartTitle = document.createElement("b");
        cartTitle.textContent = t("cartTab");
        const cartSub = document.createElement("span");
        cartSub.className = "fac_watch-sub fac_cart-sub";
        const cartRef = document.createElement("button");
        cartRef.type = "button";
        cartRef.className = "fac_deals-refresh fac_cart-refresh";
        cartRef.title = t("reloadDesc");
        cartRef.textContent = "↻";
        cartRef.addEventListener("click", () => refreshDeals(true));
        cartHead.appendChild(cartTitle);
        cartHead.appendChild(cartSub);
        cartHead.appendChild(cartRef);

        const cartActions = document.createElement("div");
        cartActions.className = "fac_watch-actions";
        cartActions.appendChild(mkSelectAll("fac_cart-all", (checked) => {
            const keys = (dealState.deals || []).map((d) => d.key);
            G_Objs.cartSel = new Set(checked ? keys : []);
            renderDeals();
        }));
        const cartWatchSelBtn = mkPaneBtn("cart-watch-selected", uiCartAction);
        const cartWatchSelFmt = t("watchSelected");
        cartWatchSelBtn.textContent = typeof cartWatchSelFmt === "function" ? cartWatchSelFmt(0) : String(cartWatchSelFmt);
        cartWatchSelBtn.title = t("watchAddTitle");
        cartWatchSelBtn.disabled = true;
        const cartBuySelBtn = mkPaneBtn("cart-buy-selected", uiCartAction);
        const cartBuySelFmt = t("buySelected");
        cartBuySelBtn.textContent = typeof cartBuySelFmt === "function" ? cartBuySelFmt(0) : String(cartBuySelFmt);
        cartBuySelBtn.title = t("buyOnlyOne");
        cartBuySelBtn.disabled = true;
        const cartWatchAllBtn = mkPaneBtn("cart-watch-all", uiCartAction);
        cartWatchAllBtn.textContent = t("watchAllFromCart");
        cartWatchAllBtn.title = t("watchAddTitle");
        cartActions.appendChild(cartWatchSelBtn);
        cartActions.appendChild(cartBuySelBtn);
        cartActions.appendChild(cartWatchAllBtn);

        const cartList = document.createElement("div");
        cartList.className = "fac_watch-list fac_cart-list";

        cartPane.appendChild(cartHead);
        cartPane.appendChild(cartActions);
        cartPane.appendChild(cartList);

        // 旧版批量工具收进折叠区, 保留导入/导出/送礼/清空购物车等功能
        const moreTools = document.createElement("details");
        moreTools.className = "fac_more";
        const moreSummary = document.createElement("summary");
        moreSummary.textContent = t("moreTools");
        moreTools.appendChild(moreSummary);
        const moreBody = document.createElement("div");
        moreBody.className = "fac_more-body";
        moreBody.appendChild(btnArea);
        moreBody.appendChild(genBr());
        moreBody.appendChild(inputBox);
        moreBody.appendChild(genBr());
        moreBody.appendChild(btnArea2);
        moreTools.appendChild(moreBody);
        cartPane.appendChild(moreTools);

        // ---- 观察清单页签 ----
        const watchPane = document.createElement("div");
        watchPane.className = "fac_tabpane fac_tabpane-watch";
        watchPane.hidden = true;

        const watchHead = document.createElement("div");
        watchHead.className = "fac_watch-head";
        const watchTitle = document.createElement("b");
        watchTitle.textContent = t("watchTab");
        const watchSub = document.createElement("span");
        watchSub.className = "fac_watch-sub";
        watchHead.appendChild(watchTitle);
        watchHead.appendChild(watchSub);

        const watchActions = document.createElement("div");
        watchActions.className = "fac_watch-actions";
        watchActions.appendChild(mkSelectAll("fac_watch-all", (checked) => {
            const keys = watchState.items.map((it) => it.key);
            G_Objs.watchSel = new Set(checked ? keys : []);
            renderWatchlist();
        }));
        const watchToCartSelBtn = mkPaneBtn("watch-to-cart-selected", uiWatchAction);
        const toCartSelFmt = t("toCartSelected");
        watchToCartSelBtn.textContent = typeof toCartSelFmt === "function" ? toCartSelFmt(0) : String(toCartSelFmt);
        watchToCartSelBtn.title = t("watchToCartTitle");
        watchToCartSelBtn.disabled = true;
        const watchAllToCartBtn = mkPaneBtn("all-to-cart", uiWatchAction);
        watchAllToCartBtn.textContent = t("watchAllToCart");
        watchAllToCartBtn.title = t("watchToCartTitle");
        watchActions.appendChild(watchToCartSelBtn);
        watchActions.appendChild(watchAllToCartBtn);

        const watchList = document.createElement("div");
        watchList.className = "fac_watch-list fac_watch-items";

        const watchIo = document.createElement("div");
        watchIo.className = "fac_watch-actions fac_watch-io";
        const mkIoBtn = (act, label) => {
            const b = mkPaneBtn(act, uiWatchAction);
            b.textContent = label;
            return b;
        };
        watchIo.appendChild(mkIoBtn("export", t("watchExport")));
        watchIo.appendChild(mkIoBtn("import", t("watchImport")));
        watchIo.appendChild(mkIoBtn("clear", t("watchClear")));

        const watchBox = genTxt(GM_getValue("fac_watch_text") ?? "", t("watchPlaceholder"));
        watchBox.className = "fac_inputbox fac_watch-text";
        G_Objs.watchBox = watchBox;

        watchPane.appendChild(watchHead);
        watchPane.appendChild(watchActions);
        watchPane.appendChild(watchList);
        watchPane.appendChild(watchIo);
        watchPane.appendChild(watchBox);

        fastAddCartPanel.appendChild(tabBar);
        fastAddCartPanel.appendChild(cartPane);
        fastAddCartPanel.appendChild(watchPane);

        const setWatchTab = (tab, persist) => {
            const next = tab === "watch" ? "watch" : "cart";
            G_Objs.watchTab = next;
            tabCart.classList.toggle("on", next === "cart");
            tabWatch.classList.toggle("on", next === "watch");
            cartPane.hidden = next !== "cart";
            watchPane.hidden = next !== "watch";
            if (persist !== false) GM_setValue("fac_watch_tab", next);
        };
        tabCart.addEventListener("click", () => setWatchTab("cart"));
        tabWatch.addEventListener("click", () => setWatchTab("watch"));
        setWatchTab(GM_getValue("fac_watch_tab", "cart"), false);
        G_Objs.setWatchTab = setWatchTab;
        renderWatchlist();

        window.addEventListener("beforeunload", () => {
            GM_setValue("fac_cart", inputBox.value);
            GM_setValue("fac_discount", chkDiscount.checked);
            GM_setValue("fac_discount2", chkDiscount2.checked);
            GM_setValue("fac_watch_text", watchBox.value);
        });

        //等待购物车加载完毕, 显示额外面板
        //2026-12 新版购物车为 React 渲染, 且页面里可能同时存在隐藏的 SSR 模板;
        //优先挂到「可见的购物车主面板」内、内容区之前, 被重绘移除时自动补挂
        const findMountPoint = () => {
            const mains = [...document.querySelectorAll("section > div:last-child > div[class$='Panel']")].filter(
                (el) => el.getClientRects().length > 0
            );
            for (const main of mains) {
                const content = [...main.children].find(
                    (el) => el.tagName === "DIV" && el.classList.contains("Panel")
                );
                if (content) return { host: main, before: content };
            }
            //旧版页面 fallback
            const legacy = [
                ...document.querySelectorAll(
                    "section>div:last-child>div[class$='Panel']>div[class$='Panel']>div:last-child div[class$='Panel']"
                ),
            ].find((el) => el.getClientRects().length > 0);
            if (legacy && legacy.parentElement) {
                return { host: legacy.parentElement, before: legacy };
            }
            return null;
        };
        const mountPanel = () => {
            const point = findMountPoint();
            if (!point) return false;
            if (fastAddCartPanel.parentElement === point.host) return true;
            point.host.insertBefore(fastAddCartPanel, point.before);
            // 剛掛上頁面時補畫內容 (首次同步呼叫時尾部 const 尚未初始化, 延到下一輪事件迴圈)
            setTimeout(() => {
                try {
                    renderDeals();
                    renderWatchlist();
                    applyRowMarks();
                } catch (e) {}
            }, 0);
            return true;
        };
        mountPanel();
        const timer = setInterval(() => {
            if (!fastAddCartPanel.isConnected) mountPanel();
        }, 1500);

        // 购物车优惠: 折扣到期 / SteamDB / 史低 (延迟到脚本其余初始化完成后再跑)
        setTimeout(() => refreshDeals(false), 0);
        setInterval(() => {
            if (!fastAddCartPanel.isConnected || !dealState.deals.length) return;
            applyRowMarks();
            // 购物车页面重排/加载完成后, 同步我们清单列的显示顺序
            const domOrder = cartDomOrderKeys(dealState.deals);
            if (domOrder.join("|") !== (G_Objs.cartOrder || "")) renderDeals();
            const dbox = document.querySelector(".fac_cart-list");
            if (dbox && !dbox.firstChild) renderDeals();
            for (const b of document.querySelectorAll(".fac_cart-list .fac_badge[data-end-ts], .fac_watch-list .fac_badge[data-end-ts]")) {
                const endTs = Number(b.dataset.endTs) || 0;
                if (!endTs) continue;
                const label = "⏳ " + remainLabel(endTs);
                if (b.textContent !== label) {
                    b.textContent = label;
                    b.className = "fac_badge fac_badge--" + dealSeverity(endTs);
                }
            }
        }, 5000);
    }

    // getStoreItem([730], null, null).then((data) => console.log(data)).catch(err => console.error(err))
    // getAccountCart().then((data) => console.log(data)).catch(err => console.error(err))
    // addItemsToAccountCart(null, [28627]).then((data) => console.log(data)).catch(err => console.error(err))

    //始终在右上角显示购物车按钮
    const cart_btn = document.getElementById("store_header_cart_btn");
    if (cart_btn !== null) {
        cart_btn.style.display = "";
    }

    //导入购物车
    function importCart(text, onlyOnSale = false) {
        const regFull = new RegExp(/(app|a|bundle|b|sub|s)\/(\d+)/);
        const regShort = new RegExp(/^([\s]*|)(\d+)/);

        return new Promise(async (resolve, reject) => {
            showProgressDialog();

            const timer = setInterval(async () => {
                let txt = document.getElementById("fac_diag");
                if (txt) {
                    clearInterval(timer);

                    const txts = text.split("\n");

                    const result = [];

                    const appIds = [];
                    const subIds = [];
                    const bundleIds = [];

                    const targetSubIds = [];
                    const targetBundleIds = [];

                    try {
                        txt.textContent = "0/4 开始读取输入信息";

                        for (let line of txts) {
                            if (line.trim() === "") {
                                continue;
                            }
                            const tmp = line.split("#")[0];

                            const match = line.match(regFull) ?? line.match(regShort);
                            if (!match) {
                                if (line.search("=====") === -1) {
                                    result.push(`${tmp} #${t("formatError")}`);
                                } else {
                                    result.push(line);
                                }
                                continue;
                            }

                            let [_, type, subID] = match;
                            subID = parseInt(subID);
                            if (subID !== subID) {
                                result.push(`${tmp} #${t("formatError")}`);
                                continue;
                            }

                            switch (type.toLowerCase()) {
                                case "":
                                case "a":
                                case "app":
                                    type = "app";
                                    appIds.push(subID);
                                    break;
                                case "s":
                                case "sub":
                                    type = "sub";
                                    subIds.push(subID);
                                    break;
                                case "b":
                                case "bundle":
                                    type = "bundle";
                                    bundleIds.push(subID);
                                    break;
                                default:
                                    result.push(`${tmp} #${t("formatError")}`);
                                    continue;
                            }
                        }

                        const count = appIds.length + subIds.length + bundleIds.length;
                        txt.textContent = `1/4 成功读取 ${count} 个输入内容`;

                        if (count > 0) {
                            txt.textContent = "1/4 开始读取游戏信息";
                            const store_items = await getStoreItem(appIds, subIds, bundleIds);

                            console.log(store_items);

                            txt.textContent = "2/4 读取游戏信息成功";

                            for (let { appid, purchase_options } of store_items) {
                                if (!purchase_options) {
                                    continue;
                                }

                                //输入值包含AppId, 解析可购买项
                                if (appIds.includes(appid)) {
                                    if (purchase_options.length >= 1) {
                                        const {
                                            packageid,
                                            bundleid,
                                            purchase_option_name: name,
                                            discount_pct: discount,
                                            formatted_final_price: price,
                                        } = purchase_options[0];
                                        if (discount) {
                                            if (packageid) {
                                                result.push(
                                                    `sub/${packageid} #app/${appid} #${name} 💳 ${price} 🔖 ${discount}`
                                                );
                                                targetSubIds.push(packageid);
                                            } else if (bundleid) {
                                                result.push(
                                                    `bundle/${bundleid} #app/${appid} #${name} 💳 ${price} 🔖 ${discount}`
                                                );
                                                targetBundleIds.push(bundleid);
                                            }
                                        } else {
                                            if (packageid) {
                                                if (!onlyOnSale) {
                                                    result.push(
                                                        `sub/${packageid} #app/${appid} #${name} 💳 ${price}`
                                                    );
                                                    targetSubIds.push(packageid);
                                                } else {
                                                    result.push(
                                                        `sub/${packageid} #app/${appid} #排除 #${name} 💳 ${price}`
                                                    );
                                                }
                                            } else if (bundleid) {
                                                if (!onlyOnSale) {
                                                    result.push(
                                                        `bundle/${bundleid} #app/${appid} #${name} 💳 ${price}`
                                                    );
                                                    targetBundleIds.push(bundleid);
                                                } else {
                                                    result.push(
                                                        `bundle/${bundleid} #app/${appid} #排除 #${name} 💳 ${price}`
                                                    );
                                                }
                                            }
                                        }
                                    } else {
                                        result.push(`${tmp} #无可购买项目`);
                                    }
                                }

                                for (let {
                                    packageid,
                                    bundleid,
                                    purchase_option_name: name,
                                    discount_pct: discount,
                                    formatted_final_price: price,
                                } of purchase_options) {
                                    if (discount) {
                                        if (packageid && subIds.includes(packageid)) {
                                            result.push(
                                                `sub/${packageid} #${name} 💳 ${price} 🔖 ${discount}`
                                            );
                                            targetSubIds.push(packageid);
                                        } else if (bundleid && bundleIds.includes(bundleid)) {
                                            result.push(
                                                `bundle/${bundleid} #${name} 💳 ${price} 🔖 ${discount}`
                                            );
                                            targetBundleIds.push(bundleid);
                                        }
                                    } else {
                                        if (packageid && subIds.includes(packageid)) {
                                            if (!onlyOnSale) {
                                                result.push(`sub/${packageid} #${name} 💳 ${price}`);
                                                targetSubIds.push(packageid);
                                            } else {
                                                result.push(
                                                    `sub/${packageid} #排除 #${name} 💳 ${price}`
                                                );
                                            }
                                        } else if (bundleid && bundleIds.includes(bundleid)) {
                                            if (!onlyOnSale) {
                                                result.push(`bundle/${bundleid} #${name} 💳 ${price}`);
                                                targetBundleIds.push(bundleid);
                                            } else {
                                                result.push(
                                                    `bundle/${bundleid} #排除 #${name} 💳 ${price}`
                                                );
                                            }
                                        }
                                    }
                                }
                            }

                            txt.textContent = "3/4 解析游戏信息成功";

                            const targets = [
                                ...targetSubIds.map((id) => ["sub", id]),
                                ...targetBundleIds.map((id) => ["bundle", id]),
                            ];

                            if (targets.length === 0) {
                                txt.textContent = "4/4 没有需要添加的项目";
                                Swal.close();
                                resolve(result.join("\n"));
                                return;
                            }

                            const data = await addItemsToAccountCart(
                                targetSubIds,
                                targetBundleIds,
                                false,
                                (done, total) => {
                                    txt.textContent = `3/4 添加中 ${done} / ${total}`;
                                }
                            );
                            console.log(data);

                            if (data.failed.length) {
                                txt.textContent = `4/4 完成, ${data.failed.length} 个未加入: ${data.failed.join(", ")}`;
                            } else {
                                txt.textContent = "4/4 导入购物车成功";
                            }

                            Swal.close();

                            if (data.failed.length === 0) {
                                setTimeout(() => {
                                    window.location.reload();
                                }, 1000);
                            }
                            resolve(result.join("\n"));
                        } else {
                            txt.textContent = "4/4 尚未输入有效内容";
                            Swal.close();
                            resolve(result.join("\n"));
                        }
                    } catch (err) {
                        console.error(err);
                        const msg = err && err.message ? err.message : String(err);
                        Swal.fire({
                            title: t("tips"),
                            text: "导入失败: " + msg,
                            theme: "auto",
                            icon: "error",
                            confirmButtonText: t("ok"),
                        });
                        resolve(result.join("\n"));
                    }
                }
            }, 200);
        });
    }
    //导出购物车 (2026-12: um/AccountCart/GetCart + GetItems 补名称与现价)
    function exportCart(onlyOnsale = false) {
        return new Promise(async (resolve, reject) => {
            showProgressDialog();

            const timer = setInterval(async () => {
                let txt = document.getElementById("fac_diag");
                if (txt) {
                    clearInterval(timer);

                    const result = [];

                    try {
                        txt.textContent = "0/4 开始读取账号购物车";

                        const { line_items } = await getAccountCart();

                        const subIds = [];
                        const bundleIds = [];
                        for (let { packageid, bundleid } of line_items || []) {
                            if (packageid) subIds.push(packageid);
                            else if (bundleid) bundleIds.push(bundleid);
                        }

                        const count = subIds.length + bundleIds.length;
                        txt.textContent = `1/4 成功读取 ${count} 个购物车内容`;

                        if (count > 0) {
                            txt.textContent = "1/4 开始读取游戏信息";
                            const store_items = await getStoreItem(null, subIds, bundleIds);
                            txt.textContent = "2/4 读取游戏信息成功";

                            const gameInfo = {};
                            for (let { purchase_options } of store_items || []) {
                                if (!purchase_options) continue;
                                for (let {
                                    packageid,
                                    bundleid,
                                    purchase_option_name,
                                    discount_pct,
                                    formatted_final_price,
                                } of purchase_options) {
                                    let key;
                                    if (packageid) key = `sub/${packageid}`;
                                    else if (bundleid) key = `bundle/${bundleid}`;
                                    else continue;
                                    gameInfo[key] = {
                                        name: purchase_option_name,
                                        discount: discount_pct,
                                        price: formatted_final_price,
                                    };
                                }
                            }

                            txt.textContent = "3/4 解析游戏信息成功";
                            if (line_items) {
                                for (let {
                                    packageid,
                                    bundleid,
                                    price_when_added,
                                } of line_items) {
                                    let key;
                                    if (packageid) key = `sub/${packageid}`;
                                    else if (bundleid) key = `bundle/${bundleid}`;
                                    else continue;
                                    const info = gameInfo[key] || {};
                                    const name = info.name || "_";
                                    const price =
                                        info.price ||
                                        price_when_added?.formatted_amount ||
                                        "";
                                    if (info.discount) {
                                        result.push(
                                            `${key} #${name} 💳 ${price} 🔖 ${info.discount}`
                                        );
                                    } else if (!onlyOnsale) {
                                        result.push(`${key} #${name} 💳 ${price}`);
                                    }
                                }
                            }

                            txt.textContent = "3/4 导出购物车信息成功";
                            Swal.close();

                            resolve(result.join("\n"));
                        } else {
                            txt.textContent = "4/4 购物车内容为空";
                            Swal.close();
                            resolve(result.join("\n"));
                        }
                    } catch (err) {
                        console.error(err);
                        const msg = err && err.message ? err.message : String(err);
                        Swal.fire({
                            title: t("tips"),
                            text: "导出失败: " + msg,
                            theme: "auto",
                            icon: "error",
                            confirmButtonText: t("ok"),
                        });
                        resolve(result.join("\n"));
                    }
                }
            }, 200);
        });
    }

    //编辑购物车
    async function editCart(setToGift = false, setToPrivate = false) {
        const setGiftInfo = await inputGiftee(setToGift);

        return new Promise(async (resolve, reject) => {
            showProgressDialog();

            const timer = setInterval(async () => {
                let txt = document.getElementById("fac_diag");
                if (txt) {
                    clearInterval(timer);

                    const lineItemIds = [];

                    try {
                        txt.textContent = "0/3 开始读取账号购物车";

                        const { line_items } = await getAccountCart();

                        if (line_items) {
                            for (const {
                                line_item_id,
                                flags: { is_gift, is_private },
                                gift_info,
                            } of line_items) {
                                const accountid_giftee =
                                    gift_info?.accountid_giftee?.toString() ?? "";

                                console.log(
                                    line_item_id,
                                    is_gift,
                                    is_private,
                                    accountid_giftee
                                );

                                //跳过无需处理的id
                                if (setToGift) {
                                    if (
                                        is_gift &&
                                        setGiftInfo?.accountid_giftee == accountid_giftee
                                    ) {
                                        continue;
                                    }
                                } else if (setToPrivate) {
                                    if (is_private) {
                                        continue;
                                    }
                                } else {
                                    if (!is_gift && !is_private) {
                                        continue;
                                    }
                                }

                                lineItemIds.push(line_item_id);
                            }
                        }

                        console.log(lineItemIds);

                        const count = lineItemIds.length;
                        txt.textContent = `1/3 共计 ${count} 个待修改购物车内容`;

                        if (count > 0) {
                            for (let i = 0; i < count; i++) {
                                const itemId = lineItemIds[i];
                                await editAccountCart(
                                    itemId,
                                    setToGift,
                                    setToPrivate,
                                    setGiftInfo
                                );
                                txt.textContent = `2/3 当前进度 ${i + 1} / ${count}`;
                            }

                            txt.textContent = "3/3 批量修改购物车成功";

                            setTimeout(() => Swal.close(), 1000);
                            resolve();
                        } else {
                            txt.textContent = "3/3 购物车无需修改";

                            setTimeout(() => Swal.close(), 1000);
                            resolve();
                        }
                    } catch (err) {
                        console.error(err);
                        const msg = err && err.message ? err.message : String(err);
                        Swal.fire({
                            title: t("tips"),
                            text: "修改失败: " + msg,
                            theme: "auto",
                            icon: "error",
                            confirmButtonText: t("ok"),
                        });
                        resolve();
                    }
                }
            }, 200);
        });
    }

    const steamIdConvert = BigInt("0x110000100000000");

    function inputGiftee(isGift = false) {
        const nickname =
            document.querySelector("#account_pulldown")?.textContent?.trim() ??
            "unknown";

        return new Promise((resolve, reject) => {
            if (!isGift) {
                resolve(null);
            } else {
                Swal.fire({
                    title: "提示",
                    input: "text",
                    theme: 'auto',
                    inputLabel: "请输入礼物接收人的 SteamID 或者好友代码, 可以留空",
                    showCancelButton: true,
                    confirmButtonText: t("ok"),
                    cancelButtonText: t("skipGiftee"),
                    inputValidator: (value) => {
                        try {
                            const id = BigInt(value.trim());
                            if (id == 0) {
                                return "输入数值有误";
                            }
                        } catch (err) {
                            return "输入数值有误";
                        }
                    }
                }).then(({ isConfirmed, isDenied, isDismissed, value: text }) => {
                    if (isConfirmed) {
                        try {
                            let steamId = BigInt(text.trim());
                            if (steamId == 0) {
                                throw "输入数值有误";
                            }
                            if (steamId > steamIdConvert) {
                                steamId -= steamIdConvert;
                            }
                            const giftInfo = {
                                accountid_giftee: steamId.toString(),
                                gift_message: {
                                    gifteename: steamId.toString(),
                                    message: "Send by Fast_Add_Cart",
                                    sentiment: nickname,
                                    signature: nickname,
                                },
                                time_scheduled_send: 0,
                            };
                            resolve(giftInfo);
                        } catch (err) {
                            // ShowAlertDialog("提示", "输入数值有误").then(() => resolve(null));
                            Swal.fire({
                                title: "提示",
                                text: "输入数值有误",
                                theme: 'auto',
                                icon: "error",
                            }).then(() => resolve(null));
                        }
                    } else {
                        resolve(null);
                    }
                });

                // SteamFacade.showPromptDialog(
                //     "提示",
                //     "请输入礼物接收人的 SteamID 或者好友代码, 可以留空",
                //     "确认",
                //     "跳过"
                // )
                //     .done((text) => {
                //         try {
                //             let steamId = BigInt(text.trim());
                //             if (steamId == 0) {
                //                 throw "输入数值有误";
                //             }
                //             if (steamId > steamIdConvert) {
                //                 steamId -= steamIdConvert;
                //             }
                //             const giftInfo = {
                //                 accountid_giftee: steamId.toString(),
                //                 gift_message: {
                //                     gifteename: steamId.toString(),
                //                     message: "Send by Fast_Add_Cart",
                //                     sentiment: nickname,
                //                     signature: nickname,
                //                 },
                //                 time_scheduled_send: 0,
                //             };
                //             resolve(giftInfo);
                //         } catch (err) {
                //             ShowAlertDialog("提示", "输入数值有误").then(() => resolve(null));
                //         }
                //     })
                //     .fail(() => {
                //         resolve(null);
                //     });
            }
        });
    }

    // 同源 /um/StoreBrowse/GetItems/: 带登录 cookie 的个人化商品信息。套装若已拥有部分内容,
    // purchase_options 里的价格就是补齐价 (与商店页/购物车页显示一致), 并带 combined_discount_pct /
    // price_before_bundle_discount 等页面显示用的字段。返回形状对齐 api.steampowered.com JSON 版。
    async function umGetStoreItems(ids) {
        const bytes = [];
        for (const x of ids) {
            if (x.appid != null) bytes.push(...pbMsg(1, pbUInt(1, Number(x.appid))));
            else if (x.packageid != null) bytes.push(...pbMsg(1, pbUInt(2, Number(x.packageid))));
            else if (x.bundleid != null) bytes.push(...pbMsg(1, pbUInt(3, Number(x.bundleid))));
        }
        bytes.push(
            ...pbMsg(2, [...pbString(1, storeLanguage || "english"), ...pbString(3, userCountry || "TW")])
        );
        bytes.push(...pbMsg(3, [...pbUInt(7, 1), ...pbUInt(16, 1)]));
        const r = await fetch(
            "/um/StoreBrowse/GetItems/?input_protobuf_encoded=" + encodeURIComponent(toBase64(bytes)),
            { credentials: "same-origin", headers: { Accept: "application/octet-stream" } }
        );
        if (r.status !== 200) throw new Error("HTTP " + r.status);
        const buf = new Uint8Array(await r.arrayBuffer());
        if (!buf.length) throw new Error("空响应");
        const out = [];
        for (const itemF of pbAll(pbDecode(buf), 1)) {
            const it = pbDecode(itemF.value);
            const opts = [];
            for (const optF of pbAll(it, 40)) {
                const of = pbDecode(optF.value);
                const opt = {};
                if (pbNum(of, 1)) opt.packageid = pbNum(of, 1);
                if (pbNum(of, 2)) opt.bundleid = pbNum(of, 2);
                opt.purchase_option_name = pbStr(of, 3);
                if (pbBig(of, 5)) opt.final_price_in_cents = pbBig(of, 5);
                if (pbBig(of, 6)) opt.original_price_in_cents = pbBig(of, 6);
                opt.formatted_final_price = pbStr(of, 8);
                opt.formatted_original_price = pbStr(of, 9);
                opt.discount_pct = pbNum(of, 10);
                opt.bundle_discount_pct = pbNum(of, 12);
                if (pbBig(of, 14)) opt.price_before_bundle_discount = pbBig(of, 14);
                opt.formatted_price_before_bundle_discount = pbStr(of, 15);
                opt.active_discounts = pbAll(of, 20).map((dF) => {
                    const df = pbDecode(dF.value);
                    return {
                        discount_amount: pbBig(df, 1),
                        discount_description: pbStr(df, 2),
                        discount_end_date: pbNum(df, 3),
                    };
                });
                if (pbNum(of, 31)) opt.user_can_purchase_as_gift = true;
                if (pbNum(of, 57)) opt.combined_discount_pct = pbNum(of, 57);
                opts.push(opt);
            }
            const itemType = pbNum(it, 1);
            const itemId = pbNum(it, 2);
            let bestOpt = null;
            if (itemType === 2) bestOpt = opts.find((o) => o.bundleid === itemId) || opts[0] || null;
            else if (itemType === 1) bestOpt = opts.find((o) => o.packageid === itemId && o.bundleid == null) || opts[0] || null;
            else bestOpt = opts.find((o) => (o.active_discounts || []).length) || opts[0] || null;
            out.push({
                item_type: itemType,
                id: itemId,
                appid: pbNum(it, 9) || undefined,
                name: pbStr(it, 6),
                store_url_path: pbStr(it, 7),
                included_appids: pbAll(it, 12).map((f) => Number(f.value)),
                purchase_options: opts,
                best_purchase_option: bestOpt || undefined,
            });
        }
        return out;
    }

    // 获取游戏详情
    function getStoreItem(appIds = null, subIds = null, bundleIds = null) {
        return new Promise(async (resolve, reject) => {
            await ensureCountry();
            const ids = [];
            if (appIds) {
                for (let x of appIds) {
                    ids.push({ appid: x });
                }
            }
            if (subIds) {
                for (let x of subIds) {
                    ids.push({ packageid: x });
                }
            }
            if (bundleIds) {
                for (let x of bundleIds) {
                    ids.push({ bundleid: x });
                }
            }

            if (ids.length === 0) {
                reject([false, "未提供有效ID"]);
                return;
            }

            const payload = {
                ids,
                context: {
                    language: storeLanguage,
                    country_code: userCountry,
                    steam_realm: "1",
                },
                data_request: {
                    include_basic_info: true,
                    include_all_purchase_options: true,
                },
            };
            // 先走同源 /um (个人化价格: 套装补齐价); 不在商店域或失败时退回 api JSON (匿名价)
            if (typeof location !== "undefined" && /(^|\.)store\.steampowered\.com$/.test(location.hostname)) {
                try {
                    const items = await umGetStoreItems(ids);
                    if (items && items.length) {
                        resolve(items);
                        return;
                    }
                } catch (e) {
                    console.warn("[FAC] um GetItems 失败, 回退 api", e && e.message ? e.message : e);
                }
            }
            const json = encodeURI(JSON.stringify(payload));
            fetch(
                `https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=${json}`,
                {
                    method: "GET",
                }
            )
                .then(async (response) => {
                    if (response.ok) {
                        const {
                            response: { store_items },
                        } = await response.json();
                        resolve(store_items);
                    } else {
                        reject(t("networkRequestError"));
                    }
                })
                .catch((err) => {
                    reject(err);
                });
        });
    }

    /* ==================== 新版数据层 (2026-12): 同源 cookie + um 网关 ==================== */
    const pbEncoder = new TextEncoder();
    const pbDecoder = new TextDecoder();

    function pbVarint(value) {
        let v = typeof value === "bigint" ? value : BigInt(Math.trunc(Number(value)));
        if (v < 0n) v = BigInt.asUintN(64, v);
        const out = [];
        do {
            let b = Number(v & 0x7fn);
            v >>= 7n;
            if (v > 0n) b |= 0x80;
            out.push(b);
        } while (v > 0n);
        return out;
    }
    const pbKey = (field, wire) => pbVarint(BigInt(field) * 8n + BigInt(wire));
    const pbUInt = (field, v) => [...pbKey(field, 0), ...pbVarint(v)];
    const pbBool = (field, v) => pbUInt(field, v ? 1 : 0);
    const pbString = (field, str) => {
        const b = Array.from(pbEncoder.encode(String(str ?? "")));
        return [...pbKey(field, 2), ...pbVarint(b.length), ...b];
    };
    const pbMsg = (field, bytes) => [...pbKey(field, 2), ...pbVarint(bytes.length), ...bytes];

    function toBase64(bytes) {
        let bin = "";
        for (const b of bytes) bin += String.fromCharCode(b);
        return btoa(bin);
    }

    function pbDecode(buf) {
        const out = [];
        let p = 0;
        const varint = () => {
            let r = 0n;
            let shift = 0n;
            for (;;) {
                const b = buf[p++];
                if (b === undefined) throw new Error("truncated protobuf");
                r |= BigInt(b & 0x7f) << shift;
                if (!(b & 0x80)) break;
                shift += 7n;
            }
            return r;
        };
        while (p < buf.length) {
            const key = varint();
            const field = Number(key >> 3n);
            const wire = Number(key & 7n);
            if (wire === 0) {
                out.push({ field, value: varint() });
            } else if (wire === 2) {
                const len = Number(varint());
                out.push({ field, value: buf.subarray(p, p + len) });
                p += len;
            } else if (wire === 5) {
                p += 4;
            } else if (wire === 1) {
                p += 8;
            } else {
                break;
            }
        }
        return out;
    }
    const pbGet = (fields, n) => fields.find((f) => f.field === n);
    const pbAll = (fields, n) => fields.filter((f) => f.field === n);
    const pbNum = (fields, n) => {
        const f = pbGet(fields, n);
        return f ? Number(f.value) : 0;
    };
    // uint64 超出 JS 安全整数, 必须保持 BigInt 字符串
    const pbBig = (fields, n) => {
        const f = pbGet(fields, n);
        return f ? String(f.value) : "";
    };
    const pbStr = (fields, n) => {
        const f = pbGet(fields, n);
        if (!f) return "";
        if (typeof f.value === "string") return f.value;
        try {
            return pbDecoder.decode(f.value);
        } catch (e) {
            return "";
        }
    };

    // um 网关: 查询走 GET + input_protobuf_encoded, 变更走 POST + application/octet-stream
    // store / checkout 两个域都有自己的同源 /um/AccountCart 网关 (checkout 域只读; 加购在 store 域).
    async function umCall(method, bytes, isConst) {
        const umHost = /(^|\.)(store|checkout)\.steampowered\.com$/.test(location.hostname)
            ? ""
            : "https://store.steampowered.com";
        const baseUrl = umHost + "/um/AccountCart/" + method + "/";
        const baseOpts = {
            credentials: "same-origin",
            headers: { Accept: "application/octet-stream" },
        };
        try {
            if (isConst) {
                const r = await fetch(
                    baseUrl +
                        "?input_protobuf_encoded=" +
                        encodeURIComponent(toBase64(bytes)),
                    baseOpts
                );
                return {
                    status: r.status,
                    buf: new Uint8Array(await r.arrayBuffer()),
                    eresult: r.headers.get("x-eresult"),
                };
            }
            const r = await fetch(baseUrl, {
                ...baseOpts,
                method: "POST",
                headers: {
                    ...baseOpts.headers,
                    "Content-Type": "application/octet-stream",
                },
                body: new Uint8Array(bytes),
            });
            return {
                status: r.status,
                buf: new Uint8Array(await r.arrayBuffer()),
                eresult: r.headers.get("x-eresult"),
            };
        } catch (e) {
            console.error("[FAC] um 请求失败", method, e);
            return { status: 0, buf: new Uint8Array(), eresult: null };
        }
    }

    // 读取购物车 -> [{ id, packageid, bundleid, amount, priceFormatted, isGift, isPrivate, giftee }]
    // 返回 null 表示读取失败 (多为登录会话失效)
    async function getCartRaw() {
        const req = userCountry ? pbString(1, userCountry) : [];
        const { status, buf, eresult } = await umCall("GetCart", req, true);
        if (status !== 200) return null;
        if (!buf.length) {
            // 已登录的空购物车可能也返回空体; 未登录时 X-eresult=8 (Token is required)
            return eresult && eresult !== "1" ? null : [];
        }
        const cartField = pbGet(pbDecode(buf), 1);
        if (!cartField) return [];
        const items = [];
        for (const li of pbAll(pbDecode(cartField.value), 1)) {
            const f = pbDecode(li.value);
            const priceF = pbGet(f, 11);
            const flagsF = pbGet(f, 13);
            const giftF = pbGet(f, 12);
            const price = priceF ? pbDecode(priceF.value) : [];
            const flags = flagsF ? pbDecode(flagsF.value) : [];
            const gift = giftF ? pbDecode(giftF.value) : [];
            items.push({
                id: pbBig(f, 1),
                packageid: pbNum(f, 3) || null,
                bundleid: pbNum(f, 4) || null,
                amount: priceF ? pbNum(price, 1) : null,
                priceFormatted: priceF ? pbStr(price, 3) : "",
                isGift: pbNum(flags, 1) === 1,
                isPrivate: pbNum(flags, 2) === 1,
                giftee: String(pbNum(gift, 1) || ""),
            });
        }
        return items;
    }

    // 国家码兜底: 部分入口读不到 Config 时, 拉一次购物车页 SSR 解析
    async function ensureCountry() {
        if (userCountry) return userCountry;
        try {
            const r = await fetch("/cart/?l=schinese&_=" + Date.now(), {
                credentials: "include",
            });
            if (r.ok) {
                const ssr = ssrFromHtml(await r.text());
                const cc = ssr && ssr.Config && ssr.Config.COUNTRY;
                if (cc && /^[A-Z]{2}$/i.test(cc)) userCountry = cc.toUpperCase();
            }
        } catch (e) {}
        return userCountry;
    }

    function ssrFromHtml(html) {
        const m = String(html || "").match(
            /<script[^>]*id="valve-ssr-data"[^>]*>([\s\S]*?)<\/script>/i
        );
        if (!m) return null;
        try {
            return JSON.parse(m[1]);
        } catch (e) {
            return null;
        }
    }

    // 读取购物车 (保持旧接口形状, 供 exportCart / editCart 使用)
    async function getAccountCart() {
        const items = await getCartRaw();
        if (items === null) {
            throw new Error("读取购物车失败, 登录会话可能已失效, 请重新登录商店后再试");
        }
        return {
            line_items: items.map((i) => ({
                line_item_id: i.id,
                packageid: i.packageid,
                bundleid: i.bundleid,
                flags: { is_gift: i.isGift, is_private: i.isPrivate },
                gift_info: i.giftee ? { accountid_giftee: i.giftee } : null,
                price_when_added: {
                    amount_in_cents: i.amount,
                    formatted_amount:
                        i.priceFormatted ||
                        (i.amount != null ? (i.amount / 100).toFixed(2) : ""),
                },
            })),
        };
    }

    function readSessionId() {
        try {
            const uw = typeof unsafeWindow !== "undefined" ? unsafeWindow : window;
            if (uw.g_sessionID) return String(uw.g_sessionID);
        } catch (e) {}
        const m = document.cookie.match(/(?:^|;\s*)sessionid=([^;]+)/);
        if (m) return decodeURIComponent(m[1]);
        const input = document.querySelector('input[name="sessionid"]');
        return input && input.value ? input.value : "";
    }

    // 新版加购: 用页面自带表单 POST /cart/addtocart?redirect=1 (同源 cookie 认证)
    async function addViaCartForm(type, id, sid) {
        const body = new URLSearchParams();
        body.set("snr", "1_5_9__403");
        body.set("originating_snr", "");
        body.set("action", "add_to_cart");
        body.set("sessionid", sid);
        if (type === "bundle") {
            body.set("bundleid", String(id));
        } else {
            body.set("subid", String(id));
        }
        try {
            const r = await fetch(
                "https://store.steampowered.com/cart/addtocart?redirect=1",
                {
                    method: "POST",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                    },
                    body: body.toString(),
                }
            );
            return r.ok;
        } catch (e) {
            console.error("[FAC] addtocart 失败", type, id, e);
            return false;
        }
    }

    // 新版加购 (登录态): um/AccountCart/AddItemsToCart, 与新版购物车前端一致
    // CAccountCart_AddItemsToCart_Request: 1 user_country / 2 items{1:packageid, 2:bundleid, 10:gift_info, 11:flags}
    function buildAddItemsToCart(items) {
        const out = [];
        if (userCountry) out.push(...pbString(1, userCountry));
        for (const [type, id] of items) {
            const item = [
                ...(type === "bundle" ? pbUInt(2, id) : pbUInt(1, id)),
                ...pbMsg(11, [...pbBool(1, false), ...pbBool(2, false)]),
            ];
            out.push(...pbMsg(2, item));
        }
        return out;
    }

    async function addViaUmCart(items) {
        const r = await umCall("AddItemsToCart", buildAddItemsToCart(items), false);
        if (r.status !== 200) return false;
        if (r.eresult && r.eresult !== "1") return false;
        return r.buf.length > 0;
    }

    async function runPool(list, limit, worker) {
        let idx = 0;
        const run = async () => {
            while (idx < list.length) {
                const cur = idx++;
                await worker(list[cur], cur);
            }
        };
        await Promise.all(
            Array.from({ length: Math.min(limit, list.length) }, run)
        );
    }

    //添加购物车 (2026-12: 表单 POST, 3 并发, 提交后回读校验)
    async function addItemsToAccountCart(
        subIds = null,
        bundleIds = null,
        isPrivate = false,
        onProgress = null
    ) {
        const items = [];
        if (subIds) {
            for (let x of subIds) items.push(["sub", x]);
        }
        if (bundleIds) {
            for (let x of bundleIds) items.push(["bundle", x]);
        }
        if (items.length === 0) {
            throw new Error("未提供有效ID");
        }

        await ensureCountry();

        let posted = 0;
        const failed = new Set();

        // 首选: 新版购物车前端同款的 um 网关加购 (同源 cookie 认证, 无需 sessionid)
        const umOk = await addViaUmCart(items);
        if (umOk) {
            posted = items.length;
            if (onProgress) onProgress(posted, items.length);
        } else {
            // 兜底: 页面自带的加购表单 POST /cart/addtocart (需要 sessionid)
            const sid = readSessionId();
            if (!sid) {
                throw new Error("未读取到 sessionid, 请刷新页面后再试");
            }
            await runPool(items, 3, async ([type, id]) => {
                const ok = await addViaCartForm(type, id, sid);
                if (!ok) failed.add(`${type}/${id}`);
                posted++;
                if (onProgress) onProgress(posted, items.length);
            });
        }

        // POST 会 302 到 /cart/, 不以状态码判断成败, 用 GetCart 回读校验
        const cart = await getCartRaw();
        if (cart === null) {
            for (const [type, id] of items) failed.add(`${type}/${id}`);
            return { total: items.length, failed: [...failed], verified: false };
        }
        const keys = new Set(
            cart
                .map((i) =>
                    i.packageid ? "sub/" + i.packageid : "bundle/" + i.bundleid
                )
                .filter(Boolean)
        );
        for (const [type, id] of items) {
            const k = `${type}/${id}`;
            if (keys.has(k)) failed.delete(k);
            else failed.add(k);
        }
        return { total: items.length, failed: [...failed], verified: true };
    }

    // CAccountCart_ModifyLineItem_Request
    // 1 line_item_id(uint64) / 2 user_country / 10 gift_info / 11 flags{1:is_gift,2:is_private}
    function buildModifyLineItem(id, country, giftInfo, isGift, isPrivate) {
        const out = [];
        out.push(...pbUInt(1, BigInt(id)));
        if (country) out.push(...pbString(2, country));

        if (isGift && giftInfo) {
            const gm = [
                ...pbString(1, giftInfo.gift_message?.gifteename || ""),
                ...pbString(2, giftInfo.gift_message?.message || ""),
                ...pbString(3, giftInfo.gift_message?.sentiment || ""),
                ...pbString(4, giftInfo.gift_message?.signature || ""),
            ];
            const gi = [
                ...pbUInt(1, BigInt(giftInfo.accountid_giftee || 0)),
                ...pbMsg(2, gm),
                ...pbUInt(3, giftInfo.time_scheduled_send || 0),
            ];
            out.push(...pbMsg(10, gi));
        } else {
            out.push(...pbMsg(10, [])); // 显式置空, 清掉原来的收礼人
        }
        out.push(...pbMsg(11, [...pbBool(1, !!isGift), ...pbBool(2, !!isPrivate)]));
        return out;
    }

    //编辑购物车 (2026-12: um/AccountCart/ModifyLineItem, protobuf)
    async function editAccountCart(itemId, isGift, isPrivate, giftInfo = null) {
        const country = userCountry || (await ensureCountry()) || "";
        const bytes = buildModifyLineItem(itemId, country, giftInfo, isGift, isPrivate);
        const r = await umCall("ModifyLineItem", bytes, false);
        // 成功会回传 cart protobuf; 200 但 0 字节 = 未生效 (多为会话失效)
        if (r.status !== 200 || !r.buf.length) {
            throw new Error("ModifyLineItem 失败 (HTTP " + r.status + ")");
        }
        return r.buf;
    }

    //删除购物车 (2026-12: um/AccountCart/DeleteCart, 空消息)
    async function deleteAccountCart() {
        const r = await umCall("DeleteCart", [], false);
        if (r.status !== 200 || (r.eresult && r.eresult !== "1")) {
            throw new Error(
                "DeleteCart 失败 (HTTP " + r.status + " / eresult " + r.eresult + ")"
            );
        }
    }

    /* ==================== 观察清单 (watchlist): 购物车 <-> 清单 搬运 / 导入导出 ==================== */
    function escHtml(s) {
        return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => (
            { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]
        ));
    }

    // 单个商品的购买项 -> 观察清单的补全信息 (名称 / 商店路径 / 折扣快照)
    function pickOwnStoreOption(si, kind) {
        if (!si) return null;
        const opts = Array.isArray(si.purchase_options) ? si.purchase_options : [];
        const best = si.best_purchase_option || null;
        const isOwn = (o) => !!o && (kind === "bundle"
            ? o.bundleid != null
            : kind === "app"
                ? (o.packageid != null || o.bundleid != null)
                : o.bundleid == null && o.packageid != null);
        if (best && isOwn(best)) return best;
        const own = opts.filter(isOwn);
        if (own.length) {
            return own.find((o) => Array.isArray(o.active_discounts) && o.active_discounts.length) || own[0];
        }
        return best || opts[0] || null;
    }

    // 商店页/购物车页对套装显示的是 combined 折扣与「套裝折扣前」原价 (个人化);
    // /um 个人化 GetItems 的 discount_pct / original_price 只是其中一层折扣。
    function optionDisplayPct(opt, kind) {
        const combined = Number(opt && opt.combined_discount_pct) || 0;
        if (kind === "bundle" && combined > 0) return combined;
        return Number(opt && opt.discount_pct) || 0;
    }

    function optionDisplayOriginal(opt, kind) {
        if (
            kind === "bundle" &&
            Number(opt && opt.combined_discount_pct) > 0 &&
            opt.formatted_price_before_bundle_discount
        ) {
            return opt.formatted_price_before_bundle_discount;
        }
        return (opt && opt.formatted_original_price) || "";
    }

    function optionDealFields(opt, kind) {
        const out = {};
        if (!opt) return out;
        const pct = optionDisplayPct(opt, kind);
        if (pct) out.pct = pct;
        if (opt.formatted_final_price) out.priceText = opt.formatted_final_price;
        const orig = optionDisplayOriginal(opt, kind);
        if (orig) out.originalText = orig;
        if (opt.final_price_in_cents != null) out.priceCents = Number(opt.final_price_in_cents) || 0;
        let endTs = 0;
        for (const d of opt.active_discounts || []) {
            endTs = Math.max(endTs, Number(d.discount_end_date) || 0);
        }
        if (endTs) out.endTs = endTs;
        const pm = String(out.priceText || "").match(/^[^\d\-.,]+/);
        if (pm) out.pricePrefix = pm[0];
        return out;
    }

    function applyStoreItemToWatch(rec, si) {
        if (!si) return rec;
        const patch = Object.assign({}, rec);
        if (si.name) patch.name = si.name;
        if (si.store_url_path) patch.storePath = si.store_url_path;
        if (si.appid != null && rec.kind !== "app") patch.appid = String(si.appid);
        if (Array.isArray(si.included_appids)) patch.included = si.included_appids.map(String);
        if (rec.kind === "sub" || rec.kind === "bundle") {
            Object.assign(patch, optionDealFields(pickOwnStoreOption(si, rec.kind), rec.kind));
        }
        return normalizeWatchItem(patch);
    }

    // 批量补全名称/价格: 按 kind 各打一次 GetItems
    async function enrichWatchRecords(recs) {
        if (!recs || !recs.length) return;
        for (const kind of ["app", "sub", "bundle"]) {
            const list = recs.filter((r) => r && r.kind === kind);
            if (!list.length) continue;
            let items = [];
            try {
                const ids = list.map((r) => Number(r.id));
                if (kind === "app") items = await getStoreItem(ids, null, null);
                else if (kind === "sub") items = await getStoreItem(null, ids, null);
                else items = await getStoreItem(null, null, ids);
            } catch (e) {
                console.warn("[FAC] 观察清单读取商品信息失败", kind, e);
                continue;
            }
            for (const r of list) {
                const si = (items || []).find((x) => {
                    if (!x) return false;
                    if (kind === "app") return Number(x.appid != null ? x.appid : x.id) === Number(r.id);
                    if (Number(x.id) !== Number(r.id)) return false;
                    if (x.item_type != null) return Number(x.item_type) === (kind === "bundle" ? 2 : 1);
                    return true;
                });
                if (!si) continue;
                Object.assign(r, applyStoreItemToWatch(r, si));
            }
        }
    }

    // 观察清单与购物车同步 (购物车优先): 清单里已出现在购物车的条目直接移除 (同一商品不留在两边);
    // 其余条目用同源个人化 GetItems 重新取价 (套装补齐价与商店/购物车页一致). 有变化才写回并重画.
    function watchPriceSnapshot(it) {
        return JSON.stringify([
            it.name, it.storePath, it.appid, it.included, it.pct, it.endTs,
            it.priceCents, it.priceText, it.pricePrefix, it.originalText,
        ]);
    }

    async function syncWatchlistWithCart(deals) {
        if (!watchState.items.length) return;
        let changed = false;
        const pruned = pruneWatchItemsInCart(watchState.items, deals);
        if (pruned.removed.length) {
            console.info("[FAC] 观察清单移除已在购物车的条目", pruned.removed.join(", "));
            watchState.items = pruned.items;
            changed = true;
        }
        const rest = watchState.items;
        if (rest.length) {
            const before = new Map(rest.map((r) => [r, watchPriceSnapshot(r)]));
            await enrichWatchRecords(rest);
            for (const r of rest) {
                if (before.get(r) !== watchPriceSnapshot(r)) changed = true;
            }
        }
        if (changed) {
            saveWatchlist();
            renderWatchlist();
        }
    }

    // 新版购物车的真正移除接口: /um/AccountCart/RemoveItemFromCart/ (1 line_item_id, 2 user_country)
    async function removeCartLineItem(lineItemId) {
        let id;
        try {
            id = BigInt(String(lineItemId));
        } catch (e) {
            return { ok: false, why: "line_item_id 无效" };
        }
        if (id <= 0n) return { ok: false, why: "line_item_id 无效" };
        const country = userCountry || (await ensureCountry()) || "";
        const bytes = [...pbUInt(1, id), ...(country ? pbString(2, country) : [])];
        const r = await umCall("RemoveItemFromCart", bytes, false);
        if (r.status !== 200) return { ok: false, why: "HTTP " + r.status };
        if (r.eresult && r.eresult !== "1") return { ok: false, why: "eresult " + r.eresult };
        if (!r.buf || !r.buf.length) return { ok: false, why: "空响应（可能未登录）" };
        if (r.buf[0] === 0x3c) return { ok: false, why: "返回了网页（会话可能失效）" };
        return { ok: true, why: "" };
    }

    async function verifyCartLinesGone(lineIds) {
        const after = await getCartRaw();
        if (after === null) return false;
        const left = new Set(after.map((x) => String(x.id)));
        return lineIds.every((id) => !left.has(String(id)));
    }

    // 购物车 -> 观察清单. keys 为 ['sub/123','bundle/456']; 空/未传 = 全部购物车.
    // 先写入清单 -> 调 RemoveItemFromCart -> 回读 GetCart 验证; 移除失败会回滚清单, 保证不丢/不重复.
    async function moveCartToWatchlist(keys, opts) {
        opts = opts || {};
        const result = { moved: [], failed: [], error: "" };
        const cart = await getCartRaw();
        if (cart === null) {
            result.error = t("watchNeedLogin");
            return result;
        }
        const groups = new Map();
        for (const li of cart) {
            if (!li || !(li.packageid || li.bundleid)) continue;
            const k = dealKeyOf(li);
            if (!groups.has(k)) groups.set(k, []);
            groups.get(k).push(li);
        }
        const wanted = Array.isArray(keys) && keys.length ? keys : Array.from(groups.keys());
        const dealByKey = new Map((dealState.deals || []).map((d) => [d.key, d]));

        for (const key of wanted) {
            const lines = groups.get(key) || [];
            if (!lines.length) {
                result.failed.push({ key: key, why: t("watchNotInCart") });
                continue;
            }
            let rec = dealByKey.has(key) ? watchItemFromDeal(dealByKey.get(key)) : null;
            if (!rec) {
                const parts = String(key).split("/");
                rec = watchItemFromSpec({ kind: parts[0], id: Number(parts[1]), source: "cart" });
            }
            if (!rec) {
                result.failed.push({ key: key, why: "无效商品" });
                continue;
            }
            if (!rec.name) await enrichWatchRecords([rec]);

            const prevItems = watchState.items;
            const merged = mergeWatchItems(prevItems, [rec]);
            watchState.items = merged.items;
            saveWatchlist();
            renderWatchlist();

            const lineIds = lines.map((li) => li.id).filter(Boolean);
            let okAll = lineIds.length > 0;
            let why = okAll ? "" : "缺少 line_item_id";
            for (const lid of lineIds) {
                const rr = await removeCartLineItem(lid);
                if (!rr.ok) {
                    okAll = false;
                    why = rr.why;
                    break;
                }
            }
            if (okAll && !(await verifyCartLinesGone(lineIds))) {
                okAll = false;
                why = "移除后回读仍在购物车";
            }
            if (okAll) {
                result.moved.push(key);
            } else {
                watchState.items = prevItems;
                saveWatchlist();
                renderWatchlist();
                result.failed.push({ key: key, why: why });
            }
        }
        return result;
    }

    // 观察清单条目 -> 可加购的购买项 (sub/bundle). app 类型按当前商店最优购买项解析.
    async function resolveWatchTarget(item) {
        if (item.kind === "sub" || item.kind === "bundle") {
            return { kind: item.kind, id: Number(item.id) };
        }
        if (item.kind === "app") {
            let items = [];
            try {
                items = await getStoreItem([Number(item.id)], null, null);
            } catch (e) {
                return { error: t("watchNoOption") };
            }
            const si = (items || []).find((x) =>
                x && Number(x.appid != null ? x.appid : x.id) === Number(item.id)
            ) || (items || [])[0];
            if (!si) return { error: t("watchNoOption") };
            const opt = pickOwnStoreOption(si, "app");
            if (opt && opt.bundleid) return { kind: "bundle", id: Number(opt.bundleid), name: si.name || "" };
            if (opt && opt.packageid) return { kind: "sub", id: Number(opt.packageid), name: si.name || "" };
            return { error: t("watchNoOption") };
        }
        return { error: t("watchNoOption") };
    }

    // 观察清单 -> 购物车. 只移除已由 AddItemsToCart + GetCart 回读确认在购物车里的条目;
    // 已在购物车的条目直接视为成功; 失败条目保留在清单并记下 lastError.
    async function moveWatchlistToCart(keys, opts) {
        opts = opts || {};
        const result = { restored: [], already: [], failed: [], error: "" };
        const wantedSet = Array.isArray(keys) && keys.length ? new Set(keys) : null;
        const targets = watchState.items.filter((it) => !wantedSet || wantedSet.has(it.key));
        if (!targets.length) return result;

        const planned = [];
        for (const item of targets) {
            const tgt = await resolveWatchTarget(item);
            if (tgt.error) {
                item.lastError = tgt.error;
                result.failed.push({ key: item.key, why: tgt.error });
                continue;
            }
            planned.push({ item: item, target: tgt });
        }

        const confirmed = [];
        if (planned.length) {
            const cart = await getCartRaw();
            const cartKeys = new Set(
                (cart || []).filter((x) => x && (x.packageid || x.bundleid)).map((x) => dealKeyOf(x))
            );
            const toAdd = [];
            for (const p of planned) {
                const ck = watchKeyOf(p.target.kind, p.target.id);
                if (cartKeys.has(ck)) {
                    result.already.push(p.item.key);
                    confirmed.push(p.item.key);
                } else {
                    toAdd.push(p);
                }
            }
            if (toAdd.length) {
                const uniq = (arr) => [...new Set(arr)];
                const subIds = uniq(toAdd.filter((p) => p.target.kind === "sub").map((p) => p.target.id));
                const bundleIds = uniq(toAdd.filter((p) => p.target.kind === "bundle").map((p) => p.target.id));
                let res;
                try {
                    res = await addItemsToAccountCart(
                        subIds.length ? subIds : null,
                        bundleIds.length ? bundleIds : null,
                        false,
                        null
                    );
                } catch (e) {
                    res = {
                        failed: toAdd.map((p) => watchKeyOf(p.target.kind, p.target.id)),
                        error: e && e.message ? e.message : String(e),
                    };
                }
                const failedSet = new Set((res.failed || []).map(String));
                for (const p of toAdd) {
                    const ck = watchKeyOf(p.target.kind, p.target.id);
                    if (failedSet.has(ck)) {
                        p.item.lastError = t("watchToCartFailed") + (res.error ? ": " + res.error : "");
                        result.failed.push({ key: p.item.key, why: p.item.lastError });
                    } else {
                        p.item.lastError = null;
                        confirmed.push(p.item.key);
                    }
                }
            }
        }

        result.restored = confirmed.slice();
        const removeSet = new Set(confirmed);
        watchState.items = watchState.items.filter((it) => !removeSet.has(it.key));
        saveWatchlist();
        renderWatchlist();
        return result;
    }

    async function importWatchlistText(text) {
        const parsed = parseWatchlistText(text, watchState.items);
        const recs = parsed.adds
            .map((spec) => watchItemFromSpec({ kind: spec.kind, id: spec.id, name: spec.name, source: "import" }))
            .filter(Boolean);
        if (recs.length) await enrichWatchRecords(recs);
        const merged = recs.length
            ? mergeWatchItems(watchState.items, recs)
            : { items: watchState.items, added: [] };
        // 购物车优先: 已在购物车的条目 (含这次导入的) 不进观察清单
        const pruned = pruneWatchItemsInCart(merged.items, dealState.deals);
        const removed = new Set(pruned.removed);
        if (merged.added.length || pruned.removed.length) {
            watchState.items = pruned.items;
            saveWatchlist();
            renderWatchlist();
        }
        return {
            added: merged.added.filter((k) => !removed.has(k)),
            duplicates: parsed.duplicates,
            invalid: parsed.invalid,
            inCart: pruned.removed.length,
        };
    }

    /* ==================== 单件购买 (buy one at a time) ==================== */
    // 只买所选的 1 个购物车项目: 记下其余项目 -> 移出其余项目 -> 交给结账页.
    // 购买完成 (所选项从购物车消失) 或回到购物车页时, restorePendingBuy() 会把其余项目加回.
    async function isolateCartItemForBuy(key) {
        const items = await getCartRaw();
        if (items === null) return { ok: false, why: t("watchNeedLogin") };
        const target = items.find((it) => dealKeyOf(it) === key);
        if (!target) return { ok: false, why: t("watchNotInCart") };
        const others = items.filter((it) => dealKeyOf(it) !== key);
        if (!others.length) return { ok: false, why: t("buyNoOthers") };
        const pending = {
            key: key,
            at: Date.now(),
            country: userCountry || "",
            restore: others.map((it) =>
                it.bundleid
                    ? { kind: "bundle", id: Number(it.bundleid) }
                    : { kind: "sub", id: Number(it.packageid) }
            ),
        };
        saveBuyPending(pending);
        for (const it of others) {
            const r = await removeCartLineItem(it.id);
            if (!r.ok) {
                await restorePendingBuy(pending);
                return { ok: false, why: t("buyIsolateFail") + ": " + (r.why || "") };
            }
        }
        const after = await getCartRaw();
        if (after === null || after.length !== 1 || dealKeyOf(after[0]) !== key) {
            await restorePendingBuy(pending);
            return { ok: false, why: t("buyIsolateFail") };
        }
        return { ok: true, others: others.length };
    }

    // 把 pending.restore 里的项目加回购物车并回读校验; 全部成功才清掉 pending.
    async function restorePendingBuy(pending) {
        if (!pending) return { ok: true, added: 0 };
        if (!Array.isArray(pending.restore) || !pending.restore.length) {
            saveBuyPending(null);
            return { ok: true, added: 0 };
        }
        if (pending.country && !userCountry) userCountry = pending.country;
        const subIds = pending.restore.filter((x) => x.kind === "sub").map((x) => Number(x.id));
        const bundleIds = pending.restore.filter((x) => x.kind === "bundle").map((x) => Number(x.id));
        let res;
        try {
            res = await addItemsToAccountCart(
                subIds.length ? subIds : null,
                bundleIds.length ? bundleIds : null,
                false,
                null
            );
        } catch (e) {
            return { ok: false, why: e && e.message ? e.message : String(e) };
        }
        const failed = new Set((res.failed || []).map(String));
        const still = pending.restore.filter((x) => failed.has(x.kind + "/" + x.id));
        if (still.length) {
            saveBuyPending(Object.assign({}, pending, { restore: still }));
            return { ok: false, why: still.map((x) => x.kind + "/" + x.id).join(", ") };
        }
        saveBuyPending(null);
        return { ok: true, added: pending.restore.length };
    }

    // 结账页的收据区 (购买完成后才显示).
    function buyReceiptVisible() {
        const el = document.querySelector("#receipt_area, .purchase_confirmation_title");
        if (!el) return false;
        const cs = typeof window.getComputedStyle === "function" ? window.getComputedStyle(el) : null;
        if (cs && (cs.display === "none" || cs.visibility === "hidden")) return false;
        return typeof el.getClientRects === "function" ? el.getClientRects().length > 0 : true;
    }

    // 结账页: 购买完成 = 收据可见 或 所选项已从购物车消失.
    async function checkoutBuyDone(pending) {
        if (!pending) return false;
        if (buyReceiptVisible()) return true;
        const items = await getCartRaw();
        return items !== null && !items.some((it) => dealKeyOf(it) === pending.key);
    }

    function facToast(html, ms) {
        try {
            let el = document.getElementById("fac_toast");
            if (!el) {
                el = document.createElement("div");
                el.id = "fac_toast";
                el.className = "fac_toast";
                (document.body || document.documentElement).appendChild(el);
            }
            el.innerHTML = html;
            el.style.display = "block";
            clearTimeout(el._facTimer);
            el._facTimer = setTimeout(() => {
                el.style.display = "none";
            }, ms || 8000);
            return el;
        } catch (e) {
            return null;
        }
    }

    function goCheckoutPage() {
        const url = "https://checkout.steampowered.com/checkout/?accountcart=1";
        if (typeof G_Objs.navHook === "function") {
            G_Objs.navHook(url);
            return;
        }
        window.location.href = url;
    }

    // 任何匹配页面 (store / checkout) 载入时检查待恢复记录:
    // - 结账页: 轮询收据 / 购物车, 购买完成后转去购物车页恢复 (结账域 um 网关不允许加购).
    // - 商店页: 所选项已从购物车消失 -> 购买完成, 立即加回其余项目.
    // - 购物车页: 还在购物车 (取消结账/返回) -> 也加回其余项目.
    async function checkPendingBuyOnLoad() {
        const pending = loadBuyPending();
        if (!pending) return;
        if (location.hostname === "checkout.steampowered.com") {
            const tick = async () => {
                if (window.__facBuyRedirected) return;
                let done = false;
                try {
                    done = await checkoutBuyDone(pending);
                } catch (e) {}
                if (!done) return;
                window.__facBuyRedirected = true;
                const cartUrl = "https://store.steampowered.com/cart/?fac_restore=1";
                facToast(
                    "✅ " +
                        escHtml(t("buyReceiptDone")(pending.restore.length)) +
                        ' <a href="' +
                        cartUrl +
                        '">' +
                        escHtml(t("buyGoCart")) +
                        "</a>",
                    10000
                );
                setTimeout(() => {
                    if (typeof G_Objs.navHook === "function") G_Objs.navHook(cartUrl);
                    else window.location.href = cartUrl;
                }, 2500);
            };
            setInterval(tick, 2000);
            setTimeout(tick, 1000);
            return;
        }
        const items = await getCartRaw();
        if (items === null) return;
        const stillInCart = items.some((it) => dealKeyOf(it) === pending.key);
        const onCartPage = pathname.startsWith("/cart");
        if (stillInCart && !onCartPage) return;
        const res = await restorePendingBuy(pending);
        if (res.ok) {
            facToast("✅ " + escHtml(t("buyRestored")(res.added)), 8000);
            if (onCartPage) reloadSoon();
        } else {
            facToast("⚠️ " + escHtml(t("buyRestoreFail")(res.why)), 10000);
        }
    }

    function reloadSoon() {
        if (typeof G_Objs.reloadHook === "function") {
            G_Objs.reloadHook();
            return;
        }
        setTimeout(() => {
            try { window.location.reload(); } catch (e) {}
        }, 600);
    }

    function showWatchFailures(title, failed) {
        const rows = (failed || []).map((f) => {
            const it = watchState.items.find((x) => x.key === f.key);
            const name = it ? watchItemDisplayName(it) : (f.key || "?");
            return "<li><b>" + escHtml(name) + "</b><span>" + escHtml(f.why) + "</span></li>";
        }).join("");
        return showHtmlAlert(
            title,
            "<div>" + escHtml(t("watchFailures")) + "</div><ul class=\"fac_watch-fail\">" + rows + "</ul>",
            false
        );
    }

    async function uiMoveCartToWatchlist(keys) {
        const res = await moveCartToWatchlist(keys, {});
        if (res.error) {
            await showAlert(t("tips"), res.error, false);
            return;
        }
        if (res.failed.length) await showWatchFailures(t("watchMovedTitle"), res.failed);
        if (res.moved.length) {
            if (typeof G_Objs.setWatchTab === "function") G_Objs.setWatchTab("watch");
            reloadSoon();
        }
    }

    async function uiMoveWatchItemToCart(key) {
        const res = await moveWatchlistToCart([key], {});
        if (res.failed.length) {
            await showWatchFailures(t("watchRestoredTitle"), res.failed);
            return;
        }
        if (res.restored.length) reloadSoon();
    }

    function confirmDeleteWatchItem(key) {
        const it = watchState.items.find((x) => x.key === key);
        if (!it) return;
        Swal.fire({
            title: language === "EN" ? "Remove from watchlist" : "从观察清单移除",
            text: watchItemDisplayName(it),
            theme: "auto",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: t("yes"),
            cancelButtonText: t("no"),
        }).then(({ isConfirmed }) => {
            if (!isConfirmed) return;
            watchState.items = watchState.items.filter((x) => x.key !== key);
            saveWatchlist();
            renderWatchlist();
        });
    }

    function watchClearUI() {
        if (!watchState.items.length) return;
        Swal.fire({
            title: language === "EN" ? "Clear watchlist" : "清空观察清单",
            text: t("watchEmpty"),
            theme: "auto",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: t("yes"),
            cancelButtonText: t("no"),
        }).then(({ isConfirmed }) => {
            if (!isConfirmed) return;
            watchState.items = [];
            saveWatchlist();
            renderWatchlist();
        });
    }

    function watchExportUI() {
        const text = formatWatchlistText(watchState.items);
        if (!text) {
            showAlert(t("tips"), t("watchEmpty"), false);
            return;
        }
        const box = document.querySelector(".fac_watch-text");
        if (!box) return;
        if (box.value.trim() !== "") {
            Swal.fire({
                text: t("exportConfirm"),
                theme: "auto",
                showCancelButton: true,
                confirmButtonText: t("exportConfirmReplace"),
                cancelButtonText: t("exportConfirmAppend"),
            }).then(({ isConfirmed, isDenied }) => {
                if (isConfirmed) box.value = text;
                else if (isDenied) box.value = box.value.replace(/\s+$/, "") + "\n" + text;
            });
        } else {
            box.value = text;
        }
    }

    async function watchImportUI() {
        const box = document.querySelector(".fac_watch-text");
        if (!box) return;
        const res = await importWatchlistText(box.value);
        const fmt = t("watchSummary");
        const summary = typeof fmt === "function"
            ? fmt(res.added.length, res.duplicates, res.invalid, res.inCart || 0)
            : String(fmt);
        await showAlert(t("watchImportDone"), summary, res.added.length > 0 || res.invalid === 0);
    }

    async function uiCartAction(act) {
        if (act === "cart-watch-all") {
            await uiMoveCartToWatchlist(null);
            return;
        }
        if (act === "cart-watch-selected") {
            const keys = Array.from(G_Objs.cartSel || []);
            if (keys.length) await uiMoveCartToWatchlist(keys);
            return;
        }
        if (act === "cart-buy-selected") {
            const keys = Array.from(G_Objs.cartSel || []);
            if (keys.length !== 1) {
                await showAlert(t("tips"), t("buyOnlyOne"), false);
                return;
            }
            const key = keys[0];
            const deal = (dealState.deals || []).find((d) => d.key === key);
            const name = deal ? deal.name : key;
            const n = Math.max(0, (dealState.deals || []).length - 1);
            const confirm = await Swal.fire({
                title: t("buyConfirmTitle"),
                text: t("buyConfirmText")(name, n),
                theme: "auto",
                icon: "question",
                showCancelButton: true,
                confirmButtonText: t("buyConfirmOk"),
                cancelButtonText: t("no"),
            });
            if (!confirm.isConfirmed) return;
            Swal.fire({
                title: t("operation"),
                text: t("buyIsolating"),
                theme: "auto",
                showConfirmButton: false,
                allowOutsideClick: false,
                allowEscapeKey: false,
            });
            const res = await isolateCartItemForBuy(key);
            Swal.close();
            if (!res.ok) {
                await showAlert(t("tips"), res.why, false);
                return;
            }
            goCheckoutPage();
            return;
        }
    }

    async function uiWatchAction(act) {
        if (act === "watch-to-cart-selected") {
            const keys = Array.from(G_Objs.watchSel || []);
            if (!keys.length) return;
            const res = await moveWatchlistToCart(keys, {});
            if (res.failed.length) await showWatchFailures(t("watchRestoredTitle"), res.failed);
            if (res.restored.length) reloadSoon();
            return;
        }
        if (act === "all-to-cart") {
            const res = await moveWatchlistToCart(null, {});
            if (res.failed.length) await showWatchFailures(t("watchRestoredTitle"), res.failed);
            if (res.restored.length) reloadSoon();
            return;
        }
        if (act === "export") { watchExportUI(); return; }
        if (act === "import") { await watchImportUI(); return; }
        if (act === "clear") { watchClearUI(); return; }
    }

    function renderWatchlist() {
        const keys = watchState.items.map((it) => it.key);
        if (!G_Objs.watchSel) G_Objs.watchSel = new Set();
        for (const k of Array.from(G_Objs.watchSel)) {
            if (keys.indexOf(k) === -1) G_Objs.watchSel.delete(k);
        }
        const nSel = G_Objs.watchSel.size;

        const count = document.querySelector(".fac_watch-n");
        if (count) count.textContent = String(watchState.items.length);
        const sub = document.querySelector(".fac_watch-sub");
        if (sub) sub.textContent = watchState.items.length
            ? watchState.items.length + (language === "EN" ? " item(s)" : " 项")
            : "";
        const all = document.querySelector(".fac_watch-all");
        if (all) all.checked = keys.length > 0 && nSel === keys.length;
        const selBtn = document.querySelector('[data-act="watch-to-cart-selected"]');
        if (selBtn) {
            const fmt = t("toCartSelected");
            selBtn.textContent = typeof fmt === "function" ? fmt(nSel) : String(fmt);
            selBtn.disabled = nSel === 0;
        }
        const allBtn = document.querySelector('[data-act="all-to-cart"]');
        if (allBtn) allBtn.disabled = keys.length === 0;

        const list = document.querySelector(".fac_watch-items");
        if (!list) return;
        while (list.firstChild) list.removeChild(list.firstChild);
        if (!watchState.items.length) {
            const empty = document.createElement("div");
            empty.className = "fac_watch-empty";
            empty.textContent = t("watchEmpty");
            list.appendChild(empty);
            return;
        }
        for (const it of watchState.items) {
            const row = document.createElement("div");
            row.className = "fac_item fac_watch-item";
            row.dataset.key = it.key;

            const cb = document.createElement("input");
            cb.type = "checkbox";
            cb.className = "fac_cb fac_watch-cb";
            cb.dataset.key = it.key;
            cb.checked = G_Objs.watchSel.has(it.key);
            cb.title = t("selectAll");
            cb.addEventListener("change", () => {
                if (cb.checked) G_Objs.watchSel.add(it.key);
                else G_Objs.watchSel.delete(it.key);
                renderWatchlist();
            });
            row.appendChild(cb);

            const nameEl = document.createElement("a");
            nameEl.className = "fac_watch-name";
            nameEl.href = watchStoreUrl(it.kind, it.id) || "#";
            nameEl.target = "_blank";
            nameEl.rel = "noopener noreferrer";
            nameEl.textContent = watchItemDisplayName(it);
            nameEl.title = it.key;
            row.appendChild(nameEl);

            const idEl = document.createElement("span");
            idEl.className = "fac_watch-id";
            idEl.textContent = it.key;
            row.appendChild(idEl);

            if (it.pct) {
                const pct = document.createElement("span");
                pct.className = "fac_watch-disc";
                pct.textContent = "-" + it.pct + "%";
                row.appendChild(pct);
            }
            if (it.priceText) {
                const price = document.createElement("span");
                price.className = "fac_watch-price";
                price.textContent = it.priceText;
                row.appendChild(price);
            }
            if (it.endTs) {
                const badge = document.createElement("span");
                badge.className = "fac_badge fac_badge--" + dealSeverity(it.endTs);
                badge.dataset.endTs = String(it.endTs);
                badge.textContent = "⏳ " + remainLabel(it.endTs);
                badge.title = "折扣到期: " + absTime(it.endTs);
                row.appendChild(badge);
            }

            const acts = document.createElement("span");
            acts.className = "fac_watch-item-acts";
            const addBtn = document.createElement("button");
            addBtn.type = "button";
            addBtn.className = "fac_smallbtn";
            addBtn.dataset.act = "item-to-cart";
            addBtn.textContent = t("watchToCart");
            addBtn.title = t("watchToCartTitle");
            addBtn.addEventListener("click", () => uiMoveWatchItemToCart(it.key));
            const delBtn = document.createElement("button");
            delBtn.type = "button";
            delBtn.className = "fac_smallbtn fac_smallbtn--danger";
            delBtn.dataset.act = "item-delete";
            delBtn.textContent = "✕";
            delBtn.title = language === "EN" ? "Remove from watchlist" : "从观察清单移除";
            delBtn.addEventListener("click", () => confirmDeleteWatchItem(it.key));
            acts.appendChild(addBtn);
            acts.appendChild(delBtn);
            row.appendChild(acts);

            if (it.lastError) {
                const err = document.createElement("div");
                err.className = "fac_watch-err";
                err.textContent = it.lastError;
                row.appendChild(err);
            }
            list.appendChild(row);
        }
    }
    /* ==================== 观察清单 end ==================== */
    /* ==================== 购物车优惠信息: 折扣到期 / SteamDB / 史低 (IsThereAnyDeal) ==================== */
    const ITAD_CFG = {
        home: "https://isthereanydeal.com/",
        lookup: "https://api.isthereanydeal.com/lookup/id/shop/61/v1",
        info: "https://isthereanydeal.com/api/game/info/",
        shop: 61,
        sessMs: 30 * 60 * 1000,
        lowMs: 6 * 60 * 60 * 1000,
        missMs: 30 * 60 * 1000,
        gapMs: 250,
    };

    const dealState = { deals: [], loading: false, error: "" };

    const DB_SVG = '<svg viewBox="0 0 83 84" aria-hidden="true">'
        + '<path fill="currentColor" fill-rule="evenodd" d="'
        + 'M41.0645 0C63.7437 0 82.1289 8.45818 82.1289 18.8906C82.1286 23.2692 78.8889 27.2985 73.4531 30.502C'
        + '78.8892 33.705 82.1287 37.7346 82.1289 42.1133C82.1289 46.4413 78.9631 50.427 73.6406 53.6123C78.963'
        + ' 56.7973 82.1288 60.7825 82.1289 65.1104C82.1284 75.5426 63.7434 83.999 41.0645 83.999C18.3855 83.99'
        + '9 0.000555205 75.5426 0 65.1104C0.000124576 60.7827 3.1654 56.7972 8.4873 53.6123C3.16524 50.4271 1.'
        + '02266e-05 46.4411 0 42.1133C0.000201977 37.7347 3.23999 33.706 8.67578 30.5029C3.23974 27.2995 0.000'
        + '259609 23.2694 0 18.8906C0 8.45819 18.3852 8.53624e-06 41.0645 0ZM68.167 56.3027C60.9354 59.2275 51.'
        + '4506 61.0029 41.0645 61.0029C30.6784 61.0029 21.1935 59.2275 13.9619 56.3027V63.4668L13.9707 63.7422'
        + 'C14.3417 69.5114 26.3302 74.1435 41.0645 74.1436C55.7988 74.1435 67.7873 69.5114 68.1582 63.7422L68.'
        + '167 63.4668V56.3027ZM68.167 33.0801C60.9354 36.0048 51.4505 37.7803 41.0645 37.7803C30.6784 37.7803 '
        + '21.1935 36.0048 13.9619 33.0801V40.4717C13.9624 46.3681 26.0966 51.1483 41.0645 51.1484C55.7981 51.1'
        + '484 67.7861 46.5169 68.1582 40.748L68.167 40.4717V33.0801ZM41.0645 8.21387C26.0962 8.21389 13.9619 1'
        + '2.6263 13.9619 18.0693C13.9628 23.5121 26.0967 27.9248 41.0645 27.9248C56.0322 27.9248 68.1661 23.51'
        + '21 68.167 18.0693C68.167 12.6263 56.0328 8.21387 41.0645 8.21387Z'
        + '"/>'
        + '</svg>';

    function dbUrlFor(kind, id) {
        const enc = encodeURIComponent(String(id));
        if (kind === "bundle") return "https://steamdb.info/bundle/" + enc + "/";
        if (kind === "sub") return "https://steamdb.info/sub/" + enc + "/";
        return "https://steamdb.info/app/" + enc + "/";
    }

    function remainLabel(endTs) {
        const ms = Number(endTs) * 1000 - Date.now();
        if (ms <= 0) return "折扣已结束";
        const mins = Math.floor(ms / 60000);
        const d = Math.floor(mins / 1440);
        const h = Math.floor((mins % 1440) / 60);
        const m = mins % 60;
        if (d > 0) return "剩 " + d + " 天 " + h + " 小时";
        if (h > 0) return "剩 " + h + " 小时 " + m + " 分";
        return "剩 " + Math.max(1, m) + " 分钟";
    }

    function dealSeverity(endTs) {
        const hours = (Number(endTs) * 1000 - Date.now()) / 3600000;
        if (hours <= 0) return "expired";
        if (hours <= 24) return "urgent";
        if (hours <= 72) return "soon";
        if (hours <= 168) return "week";
        return "normal";
    }

    function absTime(ts) {
        const d = new Date(Number(ts) * 1000);
        const p = (n) => String(n).padStart(2, "0");
        return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
    }

    function normTxt(s) {
        return String(s == null ? "" : s).replace(/\s+/g, " ").trim();
    }

    function sameTxt(a, b) {
        const x = normTxt(a).replace(/\s+/g, "").toLowerCase();
        const y = normTxt(b).replace(/\s+/g, "").toLowerCase();
        return !!x && x === y;
    }

    // 未登录匿名购物车拿不到 um/GetCart, 退回解析购物车页 SSR 的 line_items
    function lineItemsOfSsr(ssr) {
        const out = [];
        try {
            let q = ssr && ssr.renderContext && ssr.renderContext.queryData;
            if (typeof q === "string") q = JSON.parse(q);
            for (const it of (q && q.queries) || []) {
                const d = it && it.state && it.state.data;
                if (d && Array.isArray(d.line_items)) out.push(...d.line_items);
            }
        } catch (e) {}
        return out;
    }

    async function getCartItemsForDeals() {
        const raw = await getCartRaw();
        if (raw !== null) return raw;
        try {
            const r = await fetch("/cart/?l=schinese&_=" + Date.now(), { credentials: "include" });
            if (!r.ok) return null;
            const ssr = ssrFromHtml(await r.text());
            return lineItemsOfSsr(ssr)
                .map((li) => ({
                    id: String(li.line_item_id || ""),
                    packageid: Number(li.packageid) || null,
                    bundleid: Number(li.bundleid) || null,
                    amount:
                        li.price_when_added && li.price_when_added.amount_in_cents != null
                            ? Number(li.price_when_added.amount_in_cents)
                            : null,
                    priceFormatted: "",
                    isGift: !!(li.flags && li.flags.is_gift),
                    isPrivate: !!(li.flags && li.flags.is_private),
                    giftee: "",
                }))
                .filter((x) => x.packageid || x.bundleid);
        } catch (e) {
            return null;
        }
    }

    function dealKeyOf(it) {
        return it.bundleid ? "bundle/" + it.bundleid : "sub/" + it.packageid;
    }

    function pickDealOption(si, it) {
        const list = (si && Array.isArray(si.purchase_options) ? si.purchase_options : []).filter(
            (o) => o && (it.bundleid ? o.bundleid === it.bundleid : o.packageid === it.packageid)
        );
        const best = si && si.best_purchase_option;
        if (best && (it.bundleid ? best.bundleid === it.bundleid : best.packageid === it.packageid)) {
            return best;
        }
        if (list.length) {
            return (
                list.find((o) => Array.isArray(o.active_discounts) && o.active_discounts.length) ||
                list[0]
            );
        }
        return best || (si && si.purchase_options && si.purchase_options[0]) || null;
    }

    async function buildDeals(items) {
        const subs = [...new Set(items.filter((i) => i.packageid).map((i) => i.packageid))];
        const bundles = [...new Set(items.filter((i) => i.bundleid).map((i) => i.bundleid))];
        let storeItems = [];
        try {
            storeItems = (await getStoreItem(null, subs, bundles)) || [];
        } catch (e) {
            console.warn("[FAC] 读取优惠信息失败", e);
        }
        const byKey = new Map();
        for (const si of storeItems) {
            if (!si) continue;
            if (si.item_type === 1 && si.id != null) byKey.set("sub/" + si.id, si);
            if (si.item_type === 2 && si.id != null) byKey.set("bundle/" + si.id, si);
        }
        const deals = [];
        const seen = new Set();
        for (const it of items) {
            const key = dealKeyOf(it);
            if (seen.has(key)) continue;
            seen.add(key);
            const si =
                byKey.get(key) ||
                storeItems.find((x) =>
                    (x.purchase_options || []).some((o) =>
                        it.bundleid ? o.bundleid === it.bundleid : o.packageid === it.packageid
                    )
                );
            const opt = pickDealOption(si, it) || {};
            let endTs = 0;
            for (const d of opt.active_discounts || []) {
                const t = Number(d.discount_end_date) || 0;
                if (t > endTs) endTs = t;
            }
            // 购物车行上的 price_when_added 才是购物车页实际显示的金额 (已拥有部分套装时是补齐价);
            // 同源 /um GetItems 现在也给补齐价, 但购物车行仍是最终依据。
            const optPriceText = String(opt.formatted_final_price || "").trim();
            const optCents = Number(opt.final_price_in_cents) || 0;
            const optPrefixMatch = optPriceText.match(/^[^\d\-.,]+/);
            const optPrefix = optPrefixMatch ? optPrefixMatch[0] : "";
            const cartCents =
                it.amount != null && Number.isFinite(Number(it.amount)) ? Number(it.amount) : null;
            const cartText = String(it.priceFormatted || "").trim();
            const hasCartPrice = cartCents != null || cartText !== "";
            const priceCents = hasCartPrice && cartCents != null ? cartCents : optCents;
            const priceText =
                cartText ||
                (hasCartPrice && cartCents != null
                    ? optPrefix + (cartCents / 100).toFixed(2)
                    : optPriceText);
            // 购物车价与 GetItems 标价不同时 (价格已变动), GetItems 的折扣与原价不能再套到购物车价上。
            const priceDiffers = hasCartPrice && optCents > 0 && priceCents !== optCents;
            const kind = it.bundleid ? "bundle" : "sub";
            const pct = priceDiffers ? 0 : optionDisplayPct(opt, kind);
            const pm = String(priceText).match(/^[^\d\-.,]+/);
            const pricePrefix = pm ? pm[0] : "";
            const included =
                si && Array.isArray(si.included_appids)
                    ? si.included_appids.map(String)
                    : si && si.appid
                    ? [String(si.appid)]
                    : [];
            deals.push({
                key,
                kind,
                id: it.bundleid || it.packageid,
                packageid: it.packageid,
                bundleid: it.bundleid,
                name: (si && si.name) || opt.purchase_option_name || key,
                storePath: (si && si.store_url_path) || "",
                appid: si && si.appid ? String(si.appid) : included[0] || "",
                included,
                pct,
                endTs,
                priceCents,
                priceText,
                pricePrefix,
                originalText: priceDiffers ? "" : optionDisplayOriginal(opt, kind),
                low: null,
            });
        }
        return deals;
    }

    /* ---------- IsThereAnyDeal: Steam 商店史低 (storeLow) ---------- */
    let itadSess = null;
    let itadBusy = false;
    let itadLastAt = 0;
    let itadMapsCache = null;

    function gmRequest(opts) {
        return new Promise((resolve, reject) => {
            if (typeof GM_xmlhttpRequest !== "function") {
                reject(new Error("GM_xmlhttpRequest 不可用"));
                return;
            }
            GM_xmlhttpRequest({
                method: opts.method || "GET",
                url: opts.url,
                headers: opts.headers || {},
                data: opts.data,
                timeout: opts.timeout || 20000,
                onload: (res) => resolve({ status: res.status, responseText: res.responseText || "" }),
                onerror: () => reject(new Error("网络错误")),
                ontimeout: () => reject(new Error("请求超时")),
            });
        });
    }

    function itadMaps() {
        if (itadMapsCache) return itadMapsCache;
        const read = (k) => {
            try {
                return JSON.parse(GM_getValue(k, "{}")) || {};
            } catch (e) {
                return {};
            }
        };
        itadMapsCache = {
            gid: read("fac_itad_gid"),
            low: read("fac_itad_low"),
            miss: read("fac_itad_miss"),
        };
        return itadMapsCache;
    }

    function itadSave(kind) {
        try {
            GM_setValue("fac_itad_" + kind, JSON.stringify(itadMaps()[kind]));
        } catch (e) {}
    }

    async function itadSession(force) {
        if (!force && itadSess && Date.now() - itadSess.at < ITAD_CFG.sessMs) return itadSess;
        const res = await gmRequest({ url: ITAD_CFG.home, headers: { Accept: "text/html" }, timeout: 15000 });
        if (res.status !== 200) throw new Error("ITAD 首页 HTTP " + res.status);
        const m = String(res.responseText || "").match(/"token"\s*:\s*"([^"]+)"/);
        if (!m) throw new Error("ITAD 首页没有 token");
        itadSess = { token: m[1], at: Date.now() };
        return itadSess;
    }

    function itadHeaders(cc, sess) {
        const h = {
            Accept: "application/json",
            "Content-Type": "application/json",
            Origin: "https://isthereanydeal.com",
            Referer: "https://isthereanydeal.com/",
        };
        if (sess) {
            h["ITAD-SessionToken"] = sess.token;
            h["Cookie"] = (cc ? "country=" + cc + "; " : "") + "sess2=" + sess.token;
        }
        return h;
    }

    async function itadLookup(keys, cc, sess) {
        const res = await gmRequest({
            method: "POST",
            url: ITAD_CFG.lookup,
            headers: itadHeaders(cc, sess),
            data: JSON.stringify(keys),
            timeout: 20000,
        });
        if (res.status !== 200) throw new Error("ITAD lookup HTTP " + res.status);
        return JSON.parse(res.responseText || "{}") || {};
    }

    async function itadGameInfo(gid, cc, sess) {
        const res = await gmRequest({
            method: "POST",
            url: ITAD_CFG.info,
            headers: itadHeaders(cc, sess),
            data: JSON.stringify({ gid: gid }),
            timeout: 20000,
        });
        if (res.status !== 200) throw new Error("ITAD info HTTP " + res.status);
        const j = JSON.parse(res.responseText || "null");
        const deals = j && Array.isArray(j.deals) ? j.deals : [];
        const d = deals.find((x) => x && Number(x.shop) === ITAD_CFG.shop);
        if (!d) return { none: true, at: Date.now() };
        const lowCents = d.storeLow && d.storeLow[0] != null ? Number(d.storeLow[0]) : 0;
        if (!isFinite(lowCents) || lowCents <= 0) return { none: true, at: Date.now() };
        const nowCents = d.priceNew && d.priceNew[0] != null ? Number(d.priceNew[0]) : 0;
        return {
            lowCents,
            nowCents,
            cur: (d.storeLow && d.storeLow[1]) || "",
            at: Date.now(),
        };
    }

    async function fillItadLows(deals, onChange) {
        if (!deals.length || typeof GM_xmlhttpRequest !== "function") return;
        const cc = userCountry || "";
        const maps = itadMaps();
        const now = Date.now();
        const pending = [];
        for (const d of deals) {
            const ck = d.key + "|" + cc;
            const cached = maps.low[ck];
            if (cached && (cached.none ? now - cached.at < ITAD_CFG.missMs : now - cached.at < ITAD_CFG.lowMs)) {
                d.low = cached;
                continue;
            }
            if (!cached && maps.miss[ck] && now - maps.miss[ck] < ITAD_CFG.missMs) continue;
            pending.push(d);
        }
        if (!pending.length) {
            if (onChange) onChange();
            return;
        }
        if (itadBusy) {
            if (onChange) onChange();
            return;
        }
        itadBusy = true;
        try {
            let sess = null;
            try {
                sess = await itadSession(false);
            } catch (e) {
                console.warn("[FAC] ITAD 会话获取失败", e && e.message ? e.message : e);
            }
            if (!sess) return;
            const needKeys = [];
            for (const d of pending) {
                if (!maps.gid[d.key] && needKeys.indexOf(d.key) === -1) needKeys.push(d.key);
            }
            if (needKeys.length) {
                try {
                    const got = await itadLookup(needKeys, cc, sess);
                    for (const k of needKeys) if (got[k]) maps.gid[k] = got[k];
                    itadSave("gid");
                } catch (e) {
                    console.warn("[FAC] ITAD lookup 失败", e && e.message ? e.message : e);
                }
            }
            for (const d of pending) {
                const ck = d.key + "|" + cc;
                const gid = maps.gid[d.key];
                if (!gid) {
                    maps.miss[ck] = Date.now();
                    itadSave("miss");
                    continue;
                }
                const wait = itadLastAt + ITAD_CFG.gapMs - Date.now();
                if (wait > 0) await new Promise((r) => setTimeout(r, wait));
                itadLastAt = Date.now();
                try {
                    const info = await itadGameInfo(gid, cc, sess);
                    maps.low[ck] = info;
                    itadSave("low");
                    d.low = info;
                } catch (e) {
                    console.warn("[FAC] ITAD info 失败", d.key, e && e.message ? e.message : e);
                }
                if (onChange) onChange();
            }
        } finally {
            itadBusy = false;
            if (onChange) onChange();
        }
    }

    function fmtCents(cents, deal) {
        const n = Number(cents) / 100;
        if (!isFinite(n) || n <= 0) return "";
        const num = n.toLocaleString("zh-TW", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        if (deal && deal.pricePrefix) return deal.pricePrefix + num;
        return num;
    }

    function dealLowText(d) {
        if (!d.low) return { text: "史低查询中…", cls: "fac_low fac_low--pending", title: "Steam 史低查询中 (IsThereAnyDeal)" };
        if (d.low.none) return null;
        const lowText = fmtCents(d.low.lowCents, d);
        // 史低比较用的是列表显示的实际价格 (含套装补齐价).
        const hit = d.priceCents > 0 && d.low.lowCents > 0 && d.priceCents <= d.low.lowCents;
        if (hit) {
            return {
                text: "🔥 史低",
                cls: "fac_low fac_low--hit",
                title: "当前 " + d.priceText + " 已是 Steam 史低（数据来自 IsThereAnyDeal）",
            };
        }
        return {
            text: "史低 " + lowText,
            cls: "fac_low",
            title: "当前 " + d.priceText + "，Steam 史低 " + lowText + "（数据来自 IsThereAnyDeal）",
        };
    }

    /* ---------- 购物车页签的商品列表 (优惠 + 多选 + ☆ 观察) ---------- */
    function updateCartSelectUI() {
        const deals = dealState.deals || [];
        const keys = deals.map((d) => d.key);
        if (!G_Objs.cartSel) G_Objs.cartSel = new Set();
        for (const k of Array.from(G_Objs.cartSel)) {
            if (keys.indexOf(k) === -1) G_Objs.cartSel.delete(k);
        }
        const n = G_Objs.cartSel.size;
        const tabN = document.querySelector(".fac_cart-n");
        if (tabN) tabN.textContent = String(keys.length);
        const sub = document.querySelector(".fac_cart-sub");
        if (sub) {
            sub.textContent = dealState.loading
                ? t("cartLoading")
                : dealState.error
                    ? dealState.error
                    : keys.length + (language === "EN" ? " item(s)" : " 项");
        }
        const all = document.querySelector(".fac_cart-all");
        if (all) all.checked = keys.length > 0 && n === keys.length;
        const selBtn = document.querySelector('[data-act="cart-watch-selected"]');
        if (selBtn) {
            const fmt = t("watchSelected");
            selBtn.textContent = typeof fmt === "function" ? fmt(n) : String(fmt);
            selBtn.disabled = n === 0;
        }
        const buyBtn = document.querySelector('[data-act="cart-buy-selected"]');
        if (buyBtn) {
            const fmt = t("buySelected");
            buyBtn.textContent = typeof fmt === "function" ? fmt(n) : String(fmt);
            buyBtn.disabled = n !== 1 || dealState.loading;
            buyBtn.title = n === 1 ? t("buySelectedTitle") : t("buyOnlyOne");
        }
        const allBtn = document.querySelector('[data-act="cart-watch-all"]');
        if (allBtn) allBtn.disabled = keys.length === 0 || dealState.loading;
    }

    // 把 API 的 line_items 对到购物车页面上实际显示的列顺序; 认不出的行留在后面按原顺序.
    function cartDomOrderKeys(deals) {
        if (!deals || !deals.length) return [];
        let rows = [];
        try {
            rows = findCartRows();
        } catch (e) {
            return [];
        }
        const out = [];
        for (const row of rows) {
            const d = rowDeal(row, deals);
            if (d && out.indexOf(d.key) === -1) out.push(d.key);
        }
        return out;
    }

    function orderedDealsByDom() {
        const deals = dealState.deals || [];
        const order = cartDomOrderKeys(deals);
        if (!order.length) return deals;
        const idx = new Map(order.map((k, i) => [k, i]));
        return deals
            .map((d, i) => ({ d: d, i: i, o: idx.has(d.key) ? idx.get(d.key) : Number.MAX_SAFE_INTEGER }))
            .sort((a, b) => (a.o - b.o) || (a.i - b.i))
            .map((x) => x.d);
    }

    function renderDeals() {
        const box = document.querySelector(".fac_cart-list");
        updateCartSelectUI();
        if (!box) return;
        while (box.firstChild) box.removeChild(box.firstChild);
        const domOrder = cartDomOrderKeys(dealState.deals || []);
        G_Objs.cartOrder = domOrder.join("|");

        if (dealState.error) {
            const err = document.createElement("div");
            err.className = "fac_watch-empty";
            err.textContent = dealState.error;
            box.appendChild(err);
            return;
        }
        if (dealState.loading && !(dealState.deals || []).length) {
            const loading = document.createElement("div");
            loading.className = "fac_watch-empty";
            loading.textContent = t("cartLoading");
            box.appendChild(loading);
            return;
        }
        if (!dealState.deals.length) {
            const empty = document.createElement("div");
            empty.className = "fac_watch-empty";
            empty.textContent = "购物车为空";
            box.appendChild(empty);
            return;
        }
        for (const d of orderedDealsByDom()) {
            const row = document.createElement("div");
            row.className = "fac_item fac_deal";
            row.dataset.key = d.key;

            const cb = document.createElement("input");
            cb.type = "checkbox";
            cb.className = "fac_cb fac_cart-cb";
            cb.dataset.key = d.key;
            cb.checked = G_Objs.cartSel.has(d.key);
            cb.title = t("selectAll");
            cb.addEventListener("change", () => {
                if (cb.checked) G_Objs.cartSel.add(d.key);
                else G_Objs.cartSel.delete(d.key);
                renderDeals();
            });
            row.appendChild(cb);

            row.appendChild(makeDbMark(d));

            const nameEl = document.createElement(d.storePath ? "a" : "span");
            nameEl.className = "fac_deal-name";
            nameEl.textContent = d.name;
            if (d.storePath) {
                nameEl.href = "https://store.steampowered.com/" + String(d.storePath).replace(/^\/+/, "");
                nameEl.target = "_blank";
                nameEl.rel = "noopener noreferrer";
            }
            row.appendChild(nameEl);

            const idEl = document.createElement("span");
            idEl.className = "fac_deal-id";
            idEl.textContent = d.key;
            row.appendChild(idEl);

            if (d.pct) {
                const pct = document.createElement("span");
                pct.className = "fac_deal-disc";
                pct.textContent = "-" + d.pct + "%";
                row.appendChild(pct);
            }
            const price = document.createElement("span");
            price.className = "fac_deal-price";
            price.textContent = d.priceText;
            row.appendChild(price);
            if (d.originalText && d.pct) {
                const orig = document.createElement("span");
                orig.className = "fac_deal-orig";
                orig.textContent = d.originalText;
                row.appendChild(orig);
            }
            if (d.endTs) {
                const badge = document.createElement("span");
                badge.className = "fac_badge fac_badge--" + dealSeverity(d.endTs);
                badge.dataset.endTs = String(d.endTs);
                badge.textContent = "⏳ " + remainLabel(d.endTs);
                badge.title = "折扣到期: " + absTime(d.endTs);
                row.appendChild(badge);
            }
            const lowV = dealLowText(d);
            if (lowV) {
                const low = document.createElement("span");
                low.className = lowV.cls;
                low.textContent = lowV.text;
                low.title = lowV.title;
                row.appendChild(low);
            }
            const wbtn = document.createElement("button");
            wbtn.type = "button";
            wbtn.className = "fac_smallbtn fac_watch-inline";
            wbtn.dataset.key = d.key;
            wbtn.textContent = t("watchAdd");
            wbtn.title = t("watchAddTitle");
            wbtn.addEventListener("click", () => uiMoveCartToWatchlist([d.key]));
            row.appendChild(wbtn);
            box.appendChild(row);
        }
    }

    /* ---------- Steam 购物车行内徽章 (像 CycleNine 版那样贴在标题旁) ---------- */
    function visibleMainPanels() {
        return [...document.querySelectorAll("section > div:last-child > div[class$='Panel']")].filter(
            (el) => el.getClientRects().length > 0
        );
    }

    function isRemoveLeaf(el) {
        if (!el || el.closest(".fac_marks")) return false;
        const t = normTxt(el.textContent);
        if (!/^(移除|删除|删掉|去掉|移出购物车|remove|delete)$/i.test(t)) return false;
        for (const c of el.children) if (normTxt(c.textContent)) return false;
        return true;
    }

    function findCartRows() {
        const rows = [];
        for (const main of visibleMainPanels()) {
            for (const el of main.querySelectorAll("div,button,a,span")) {
                if (!isRemoveLeaf(el) || !el.getClientRects().length) continue;
                let cur = el;
                for (let i = 0; i < 12 && cur.parentElement; i++) {
                    cur = cur.parentElement;
                    if (cur === main) break;
                    const links = cur.querySelectorAll('a[href*="/app/"],a[href*="/bundle/"],a[href*="/sub/"]');
                    if (!links.length) continue;
                    const removeCount = [...cur.querySelectorAll("div,button,a,span")].filter(
                        (x) => isRemoveLeaf(x) && x.getClientRects().length
                    ).length;
                    if (removeCount !== 1) break;
                    rows.push({ rowEl: cur, links: [...links].map((a) => a.getAttribute("href") || "") });
                    break;
                }
            }
        }
        return rows;
    }

    function rowDeal(row, deals) {
        const appids = [];
        const subs = [];
        const bundles = [];
        for (const href of row.links) {
            let mm = href.match(/\/app\/(\d+)/);
            if (mm) appids.push(mm[1]);
            mm = href.match(/\/bundle\/(\d+)/);
            if (mm) bundles.push(mm[1]);
            mm = href.match(/\/sub\/(\d+)/);
            if (mm) subs.push(mm[1]);
        }
        if (bundles.length) {
            const d = deals.find((x) => x.kind === "bundle" && bundles.indexOf(String(x.id)) !== -1);
            if (d) return d;
        }
        if (subs.length) {
            const d = deals.find((x) => x.kind === "sub" && subs.indexOf(String(x.id)) !== -1);
            if (d) return d;
        }
        for (const appid of appids) {
            const d = deals.find(
                (x) => (x.appid && x.appid === appid) || (x.included || []).indexOf(appid) !== -1
            );
            if (d) return d;
        }
        return null;
    }

    function titleTextNoMarks(el) {
        let out = "";
        for (const n of el.childNodes) {
            if (n.nodeType === 3) out += n.nodeValue;
            else if (n.nodeType === 1 && !(n.classList && n.classList.contains("fac_marks"))) {
                out += n.textContent;
            }
        }
        return normTxt(out);
    }

    function findTitleHost(rowEl, name) {
        let hit = null;
        for (const el of rowEl.querySelectorAll("div,span,a,h1,h2,h3,h4,p")) {
            if (el.closest(".fac_marks")) continue;
            if (sameTxt(titleTextNoMarks(el), name)) {
                if (!hit || hit.contains(el)) hit = el;
            }
        }
        if (hit) return hit;
        for (const el of rowEl.querySelectorAll("div,span")) {
            if (el.closest(".fac_marks") || el.closest("a") || el.closest("button")) continue;
            if (el.children.length === 0 && normTxt(el.textContent).length >= 2) return el;
        }
        return null;
    }

    function makeDbMark(d) {
        const a = document.createElement("a");
        a.className = "fac_db";
        a.href = dbUrlFor(d.kind, d.id);
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.title = "SteamDB 价格历史";
        a.innerHTML = DB_SVG;
        a.addEventListener("click", (ev) => ev.stopPropagation());
        return a;
    }

    function applyRowMarks() {
        const deals = dealState.deals;
        if (!deals.length) return;
        const bucket = Math.floor(Date.now() / 60000);
        for (const row of findCartRows()) {
            const d = rowDeal(row, deals);
            if (!d) continue;
            const host = findTitleHost(row.rowEl, d.name);
            if (!host) continue;
            let marks = host.querySelector(".fac_marks");
            if (!marks) {
                marks = document.createElement("span");
                marks.className = "fac_marks";
                host.appendChild(marks);
            }
            const sig =
                d.key + "|" + d.pct + "|" + d.endTs + "|" + (d.low ? JSON.stringify(d.low) : "") + "|" + bucket;
            if (marks.dataset.sig === sig && marks.firstChild) continue;
            marks.dataset.sig = sig;
            marks.dataset.key = d.key;
            while (marks.firstChild) marks.removeChild(marks.firstChild);
            marks.appendChild(makeDbMark(d));
            if (d.endTs) {
                const b = document.createElement("span");
                b.className = "fac_badge fac_badge--" + dealSeverity(d.endTs);
                b.dataset.endTs = String(d.endTs);
                b.textContent = "⏳ " + remainLabel(d.endTs);
                b.title = "折扣到期: " + absTime(d.endTs);
                marks.appendChild(b);
            }
            const lowV = dealLowText(d);
            if (lowV) {
                const l = document.createElement("span");
                l.className = lowV.cls;
                l.textContent = lowV.text;
                l.title = lowV.title;
                marks.appendChild(l);
            }
            const wb = document.createElement("button");
            wb.type = "button";
            wb.className = "fac_smallbtn fac_watch-mark";
            wb.dataset.key = d.key;
            wb.textContent = t("watchAdd");
            wb.title = t("watchAddTitle");
            wb.addEventListener("click", (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                uiMoveCartToWatchlist([d.key]);
            });
            marks.appendChild(wb);
        }
    }

    async function refreshDeals(force = false) {
        if (dealState.loading) return;
        dealState.loading = true;
        dealState.error = "";
        renderDeals();
        try {
            await ensureCountry();
            const items = await getCartItemsForDeals();
            if (items === null) {
                dealState.error = "无法读取购物车";
                dealState.loading = false;
                renderDeals();
                return;
            }
            if (!items.length) {
                dealState.deals = [];
                dealState.loading = false;
                renderDeals();
                applyRowMarks();
                syncWatchlistWithCart([]).catch((e) =>
                    console.warn("[FAC] 观察清单与购物车同步失败", e && e.message ? e.message : e)
                );
                return;
            }
            if (force) {
                const maps = itadMaps();
                const cc = userCountry || "";
                for (const k of Object.keys(maps.miss)) delete maps.miss[k];
                itadSave("miss");
                for (const k of Object.keys(maps.low)) {
                    if (k.endsWith("|" + cc)) maps.low[k].at = 0;
                }
                itadSave("low");
            }
            const deals = await buildDeals(items);
            dealState.deals = deals;
            dealState.loading = false;
            renderDeals();
            applyRowMarks();
            syncWatchlistWithCart(deals).catch((e) =>
                console.warn("[FAC] 观察清单与购物车同步失败", e && e.message ? e.message : e)
            );
            if (deals.length) {
                await fillItadLows(deals, () => {
                    renderDeals();
                    applyRowMarks();
                });
            }
        } catch (e) {
            console.error("[FAC] 优惠信息读取失败", e);
            dealState.error = "读取失败: " + (e && e.message ? e.message : e);
            dealState.loading = false;
            renderDeals();
        }
    }

    // 进度框: 只显示 #fac_diag, 无确认按钮, 由流程自己 Swal.close()
    function showProgressDialog() {
        return Swal.fire({
            html: `<h2 id="fac_diag" class="fac_diag">${t("operation")}</h2>`,
            theme: "auto",
            allowOutsideClick: false,
            allowEscapeKey: false,
            allowEnterKey: false,
            showConfirmButton: false,
        });
    }

    //显示提示
    function showAlert(title, text, succ = true) {
        // return ShowAlertDialog(`${succ ? "✅" : "❌"}${title}`, text);
        return Swal.fire({
            title,
            text,
            theme: 'auto',
            icon: succ ? 'success' : 'error',
            confirmButtonText: t("ok"),
        });
    }
    //显示提示
    function showHtmlAlert(title, text, succ = true) {
        // return ShowAlertDialog(`${succ ? "✅" : "❌"}${title}`, text);
        return Swal.fire({
            title,
            html: text,
            theme: 'auto',
            icon: succ ? 'success' : 'error',
            confirmButtonText: t("ok"),
        });
    }

    // 启动: 恢复上次「只买所选」后尚未加回的购物车项目 (store / checkout 都跑)
    checkPendingBuyOnLoad().catch((e) =>
        console.warn("[FAC] 待恢复购物车检查失败", e && e.message ? e.message : e)
    );

    // 调试 / 自动化测试入口 (Tampermonkey 沙箱内, 不污染页面业务)
    try {
        window.__FAC__ = {
            watchlist: watchState,
            core: {
                watchKindOf,
                watchKeyOf,
                watchStoreUrl,
                parseWatchSpec,
                normalizeWatchItem,
                normalizeWatchlist,
                watchItemFromDeal,
                watchItemFromSpec,
                mergeWatchItems,
                parseWatchlistText,
                formatWatchlistLine,
                formatWatchlistText,
                watchItemDisplayName,
                watchItemInCart,
                pruneWatchItemsInCart,
            },
            moveCartToWatchlist,
            moveWatchlistToCart,
            importWatchlistText,
            renderWatchlist,
            dealLowText,
            syncWatchlistWithCart,
            isolateCartItemForBuy,
            restorePendingBuy,
            loadBuyPending,
            checkoutBuyDone,
            buyReceiptVisible,
            checkPendingBuyOnLoad,
            setWatch: (items) => {
                watchState.items = normalizeWatchlist(items);
                saveWatchlist();
                renderWatchlist();
                return watchState.items;
            },
            G_Objs,
        };
    } catch (e) {}
})();

GM_addStyle(`
button.fac_listbtns {
  display: none;
  position: relative;
  z-index: 100;
  padding: 1px;
}
a.search_result_row > button.fac_listbtns {
  top: -25px;
  left: 300px;
}
a.tab_item > button.fac_listbtns {
  top: -40px;
  left: 330px;
}
a.recommendation_link > button.fac_listbtns {
  bottom: 10px;
  right: 10px;
  position: absolute;
}
div.wishlist_row > button.fac_listbtns {
  top: 35%;
  right: 30%;
  position: absolute;
}
div.game_purchase_action > button.fac_listbtns {
  right: 8px;
  bottom: 8px;
}
button.fac_cartbtns {
  padding: 4px;
  border: 1px;
}
button.fac_cartbtns:not(:last-child) {
  margin-right: 4px;
}
button.fac_cartbtns:not(:first-child) {
  margin-left: 4px;
}
a.tab_item:hover button.fac_listbtns,
a.search_result_row:hover button.fac_listbtns,
div.recommendation:hover button.fac_listbtns,
div.wishlist_row:hover button.fac_listbtns {
  display: block;
}
div.game_purchase_action:hover > button.fac_listbtns {
  display: inline;
}
button.fac_choose {
  padding: 1px;
  margin: 2px 5px;
}
textarea.fac_inputbox {
  resize: vertical;
  font-size: 12px;
  min-height: 130px;
  width: 98%;
  background: #3d4450;
  color: #fff;
  padding: 1%;
  border: gray;
  border-radius: 5px;
}

/* ===== 购物车优惠 (折扣到期 / SteamDB / 史低) ===== */
.fac_deals {
  margin-top: 8px;
  padding-top: 6px;
  border-top: 1px solid rgba(255,255,255,.12);
  font-size: 12px;
  line-height: 1.7;
  color: #c7d5e0;
}
.fac_deals-head { display:flex; align-items:center; gap:8px; margin-bottom:3px; }
.fac_deals-head b { color:#66c0f4; font-weight:600; }
.fac_deals-sub { color:#8f98a0; font-size:11px; flex:1 1 auto; }
.fac_deals-refresh { padding:0 6px; font-size:12px; line-height:18px; cursor:pointer; color:#c7d5e0; background:#3d4450; border:1px solid #55606b; border-radius:3px; }
.fac_deals-refresh:hover { color:#fff; background:#4c5866; }
.fac_deal { display:flex; align-items:center; flex-wrap:wrap; gap:6px; padding:2px 0; }
.fac_deal + .fac_deal { border-top:1px dashed rgba(255,255,255,.07); }
.fac_deal-name { color:#66c0f4; text-decoration:none; font-weight:600; }
.fac_deal-name:hover { text-decoration:underline; }
.fac_deal-disc { color:#a4d007; font-weight:700; }
.fac_deal-price { color:#fff; font-weight:600; }
.fac_deal-orig { color:#8f98a0; text-decoration:line-through; font-size:11px; }
.fac_deals-empty, .fac_low--pending { color:#8f98a0; }
.fac_db { display:inline-flex; width:14px; height:14px; color:#66c0f4; vertical-align:middle; flex:0 0 auto; }
.fac_db svg { width:100%; height:100%; display:block; }
.fac_badge {
  display:inline-flex; align-items:center; gap:2px; padding:0 6px; border-radius:9px;
  font-size:11px; line-height:16px; white-space:nowrap; font-variant-numeric:tabular-nums;
  color:#66c0f4; background:rgba(102,192,244,.12); border:1px solid rgba(102,192,244,.45);
}
.fac_badge--week { color:#ffd166; border-color:rgba(255,209,102,.5); background:rgba(255,209,102,.12); }
.fac_badge--soon { color:#ffb84d; border-color:rgba(255,184,77,.55); background:rgba(255,184,77,.14); }
.fac_badge--urgent { color:#ff6b6b; border-color:rgba(255,107,107,.6); background:rgba(255,107,107,.16); }
.fac_badge--expired { color:#8f98a0; border-color:rgba(143,152,160,.45); background:rgba(143,152,160,.12); }
.fac_low {
  display:inline-flex; align-items:center; padding:0 6px; border-radius:9px; font-size:11px; line-height:16px;
  white-space:nowrap; color:#8f98a0; background:rgba(143,152,160,.1); border:1px solid rgba(143,152,160,.35);
}
.fac_low--hit { color:#a4d007; border-color:rgba(164,208,7,.55); background:rgba(164,208,7,.12); font-weight:700; }
.fac_marks { display:inline-flex; align-items:center; flex-wrap:wrap; gap:4px; margin-left:6px; vertical-align:middle; }

/* ===== 观察清单 (watchlist) ===== */
.fac_tabs { display:flex; gap:2px; margin-bottom:6px; border-bottom:1px solid rgba(255,255,255,.15); }
.fac_tab { background:transparent; border:1px solid transparent; border-bottom:none; color:#8f98a0; padding:4px 10px; cursor:pointer; font-size:12px; border-radius:3px 3px 0 0; }
.fac_tab:hover { color:#c7d5e0; }
.fac_tab.on { color:#fff; background:#3d4450; border-color:#55606b; }
.fac_tab b { color:#66c0f4; }
.fac_tabpane[hidden] { display:none !important; }
.fac_smallbtn { padding:1px 7px; font-size:11px; line-height:18px; cursor:pointer; color:#c7d5e0; background:#3d4450; border:1px solid #55606b; border-radius:3px; }
.fac_smallbtn:hover { color:#fff; background:#4c5866; }
.fac_smallbtn--danger:hover { background:#7a2f2f; border-color:#a34a4a; color:#fff; }
.fac_watch-head { display:flex; align-items:baseline; gap:8px; margin:4px 0; }
.fac_watch-head b { color:#66c0f4; }
.fac_watch-sub { color:#8f98a0; font-size:11px; }
.fac_watch-actions { display:flex; flex-wrap:wrap; gap:6px; margin:4px 0; }
.fac_watch-io { margin-top:6px; }
.fac_watch-list { margin:4px 0; }
.fac_item { display:flex; align-items:center; flex-wrap:wrap; gap:6px; padding:4px 0; border-bottom:1px dashed rgba(255,255,255,.08); font-size:12px; }
.fac_cb { margin:0 2px 0 0; cursor:pointer; vertical-align:middle; }
.fac_selall { display:inline-flex; align-items:center; gap:4px; color:#c7d5e0; font-size:11px; cursor:pointer; }
.fac_smallbtn:disabled { opacity:.45; cursor:default; }
.fac_deal-id { color:#8f98a0; font-size:11px; }
.fac_more { margin-top:8px; border-top:1px solid rgba(255,255,255,.12); padding-top:6px; font-size:12px; color:#8f98a0; }
.fac_more summary { cursor:pointer; color:#8f98a0; font-size:12px; }
.fac_more summary:hover { color:#c7d5e0; }
.fac_more-body { margin-top:6px; }
.fac_cart-refresh { margin-left:auto; }
.fac_watch-name { color:#66c0f4; font-weight:600; text-decoration:none; max-width:100%; overflow:hidden; text-overflow:ellipsis; }
.fac_watch-name:hover { text-decoration:underline; }
.fac_watch-id { color:#8f98a0; font-size:11px; }
.fac_watch-disc { color:#a4d007; font-weight:700; }
.fac_watch-price { color:#fff; font-weight:600; }
.fac_watch-item-acts { margin-left:auto; display:inline-flex; gap:4px; }
.fac_watch-err { flex-basis:100%; color:#ff6b6b; font-size:11px; }
.fac_watch-empty { color:#8f98a0; padding:6px 0; }
.fac_watch-text { min-height:80px; margin-top:4px; }
.fac_watch-inline { margin-left:4px; }
.fac_watch-mark { margin-left:2px; }
.fac_watch-fail { margin:6px 0 0; padding-left:18px; color:#c7d5e0; }
.fac_watch-fail li span { display:block; color:#ff9b9b; font-size:11px; }
/* 只买所选 / 恢复提示 */
.fac_toast { position:fixed; right:16px; bottom:16px; z-index:2147483647; max-width:380px; padding:8px 12px; background:#1b2838; color:#c7d5e0; border:1px solid #66c0f4; border-radius:4px; box-shadow:0 2px 10px rgba(0,0,0,.5); font-size:12px; line-height:1.5; }
.fac_toast a { color:#66c0f4; text-decoration:underline; margin-left:6px; }
`);
