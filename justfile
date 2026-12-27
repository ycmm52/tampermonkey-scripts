# tampermonkey-scripts 便利指令 — 執行 `just` 看列表
# 沒有 build step；.user.js 就是交付物。

# 列出所有 recipe
default:
    @just --list

# 啟動本機腳本伺服器（只綁 127.0.0.1:8123，服務 repo 根目錄）
# 用 Chrome / ego lite 開任一網址 → Tampermonkey 更新頁 → 按「安裝／更新」
run:
    @echo "Serving $(pwd) at http://127.0.0.1:8123  (Ctrl+C to stop)"
    @echo "  http://127.0.0.1:8123/steam-fast-add-cart/steam-fast-add-cart.user.js"
    @echo "  http://127.0.0.1:8123/steam-family-library-marker/steam-family-library-marker.user.js"
    @echo "  http://127.0.0.1:8123/steam-economy-enhancer-upgraded/steam-economy-enhancer-upgraded.user.js"
    @echo "  http://127.0.0.1:8123/gemini-neon-lock/gemini-neon-lock.user.js"
    python3 -m http.server 8123 --bind 127.0.0.1

# 執行測試（Node test runner + jsdom）
test:
    npm test
