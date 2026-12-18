// ==UserScript==
// @name:zh-CN      Steam快速添加购物车 (修正版)
// @name            Fast_Add_Cart (Patched)
// @namespace       https://blog.chrxw.com/fac-patch
// @supportURL      https://blog.chrxw.com/scripts.html
// @contributionURL https://afdian.com/@chr233
// @version         5.1
// @description:zh-CN  超级方便的添加购物车体验, 不用跳转商店页, 附带导入导出购物车功能. 已适配 2026-12 新版 Steam 商店.
// @description     Add to cart without redirect to cart page, also provide import/export cart feature. Patched for the 2026-12 Steam store update.
// @author          Chr_
// @match           https://store.steampowered.com/*
// @match           https://steamcommunity.com/*
// @license         AGPL-3.0
// @icon            https://blog.chrxw.com/favicon.ico
// @grant           GM_addStyle
// @grant           GM_setClipboard
// @grant           GM_setValue
// @grant           GM_getValue
// @grant           GM_registerMenuCommand
// @grant           unsafeWindow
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
            skipGiftee: "暂不设置送礼对象"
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
            skipGiftee: "Skip giftee setting"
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

    const G_Objs = {};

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

        fastAddCartPanel.appendChild(btnArea);
        fastAddCartPanel.appendChild(genBr());
        fastAddCartPanel.appendChild(inputBox);
        fastAddCartPanel.appendChild(genBr());
        fastAddCartPanel.appendChild(btnArea2);

        window.addEventListener("beforeunload", () => {
            GM_setValue("fac_cart", inputBox.value);
            GM_setValue("fac_discount", chkDiscount.checked);
            GM_setValue("fac_discount2", chkDiscount2.checked);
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
            return true;
        };
        mountPanel();
        const timer = setInterval(() => {
            if (!fastAddCartPanel.isConnected) mountPanel();
        }, 1500);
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
                    include_all_purchase_options: true,
                },
            };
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
    async function umCall(method, bytes, isConst) {
        const baseUrl = "https://store.steampowered.com/um/AccountCart/" + method + "/";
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
`);
