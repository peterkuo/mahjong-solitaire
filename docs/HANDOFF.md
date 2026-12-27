# mahjong-solitaire 專案交接

> **狀態：本機已驗收提交，待 GH 發布員單線建倉與 Pages 發布**

## 目標與使用情境
- **Top 100 公投榜 #091｜麻將連連看 Mahjong Solitaire**（對標 Mahjong Titan / Vita Mahjong）。
- 核心定位：大字高對比 3D 立體麻將牌（純 SVG 向量繪製）、6 種經典牌堆布局（烏龜 144、蓮花大牌 72、高塔直排 144、金字塔 144、城池堡壘 144、石橋拱廊 144）、保證可解開局與洗牌、零廣告、100% 純前端靜態與離線可用。
- 主要裝置：全裝置 RWD（優先驗收桌面 `1280×800` 與手機 `390×844`，亦含橫向 `844×390` 與一鍵 `1× / 1.75×` 放大牌桌）。

## 預覽編號與 Beta 標記
- **版號**：`v001`（頁首顯示 `v001 · Beta by TaiOne`；`version.js` 嚴格保持 `const RELEASE = 'v001';`）。
- **品類歸屬**：(B) 文化／各國經典遊戲（不標記 `data-region`）；非四人台灣麻將牌局（與 `MAHJONG-GAME-SPEC.md` 屬不同品類）。
- **Beta 期暫緩項（轉正前補齊）**：
  - `locales.js` 內 `GAME_I18N` 遊戲字串目前完整提供繁體中文（`zh-TW`）與英文（`en`），其餘語系遊戲內文暫回退英文；共用殼層 `messages` 維持全 18 語系完整。
  - 轉正（移除 `Beta` 標記）前須補齊全 18 語系遊戲字串並通過 5 角色黑盒假人驗貨（Persona QA）。
- **公開清單多語名稱**：`tools/directory-names.json` 已填妥全 18 語系在地名稱並通過 `verify.mjs` 驗證。

## 檔案分工、資料保存與離線機制
- `index.html` / `style.css`：無印質感翡翠綠（預設）、胡桃木、淺亞麻三色桌布，R100 頂列減肥（`#language` 收進「？」頂端），R098 Top Layer Toast（純提示 `pointer-events: none` 不擋點牌，含復原按鈕時 `pointer-events: auto`），R099 二次確認＋5 秒復原雙保險。
- `tiles.js`：144 張經典牌面純向量 SVG 繪製（筒、條、萬、東南西北、中發白、梅蘭竹菊、春夏秋冬），支援角落阿拉伯數字與超大字牌面。
- `layouts.js`：`mulberry32` 種子亂數、6 種對稱牌堆布局、嚴格壓牌／左右阻擋規則、反向拆解建構保證可解發牌與洗牌演算法。
- `audio.js`：純 Web Audio API 合成清脆麻將音效（零外部音檔，可一鍵靜音）。
- `app.js`：`localStorage` schema v1 安全讀寫（損毀自動恢復）、種子連結分享（`#layout=...&seed=...`）、JSON 備份匯出／匯入、快捷鍵 `Z`/`Ctrl+Z` 復原、`H` 提示、`Esc` 取消、`Ctrl/⌘+S` 下載離線 HTML。
- `sw.js` / `site.js` / `download.js` / `versions.js`：瀏覽器自動查版、獨立安裝版手動更新（`hasUnsavedGameWork()` 保護進行中牌局不中斷）、`offline.html` 固定離線單檔、`history/index.json` 空清單待首發後封存。
- **統計與隱私**：GoatCounter 僅在 `https://peterkuo.github.io/mahjong-solitaire/`（及其 `index.html`）頂層線上可見時送出一次瀏覽（固定路徑與標題，不帶參數與遊戲資料）。意見與許願箱連結位於「？」底部，已保留於 `offline.html` 白名單。

## 驗收與測試結果（2026-12-26，本機）
- `node tools/icons.mjs`：已產生 `icons/app-{180,192,512}.png`（翡翠桌布＋立體象牙紅中麻將牌原創圖示）。
- `node tools/prepare-preview.mjs`：`Preview v001`，`offline.html` 同步重建完成。
- `node --test tools/verify.mjs`：**19 / 19 PASS**（0 跳過、0 失敗；含 18 語系目錄名稱、離線單檔、歷史封存相容、GoatCounter 隔離、孤兒控件檢查）。
- `node ../webapp-kit/tools/stability-lint.mjs mahjong-solitaire`：**0 error(s), 0 warn(s)**。
- `node ../webapp-kit/tools/stability-smoke.mjs mahjong-solitaire`：**5 / 5 gates PASS**。
- 無頭 Edge CDP 端到端驗證＋實拍檢視：
  - 重複 `id` = 0、寫死根路徑 = 0、`console.error` / `pageerror` / HTTP >= 400 = 0。
  - 桌面 `1280×800` 與手機 `390×844` 無水平溢位、全部可見按鈕 Hit-Test 通過且手機按鈕 >= 44px。
  - 完整走通：開局 144 張 → 提示標記 2 張 → 配對消除（142 張）→ 復原（144 張）→ 保證可解洗牌 → 切換 `Lotus · 72` 與 `Pagoda · 144` → `zh-TW` / `de` / `ar` RTL 切換無破版 → `localStorage` 重整保留進度 → `file://offline.html` 實開正常。
  - 視覺截圖已人工檢視並微調：加強 `.guide-copy strong` 粗體對比、調整 `#toast` 僅含復原按鈕時開啟 `pointer-events`。
  - 暫存驗證腳本與截圖於驗收完畢後移除。

## 本機預覽、測試與發布指令
```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
node ../webapp-kit/tools/stability-lint.mjs mahjong-solitaire
node ../webapp-kit/tools/stability-smoke.mjs mahjong-solitaire
```

## GitHub 儲存庫、Pages 與清單狀態（GH 單線解耦）
- **本機路徑**：`C:\projects\webApp\mahjong-solitaire`（獨立 Git，分支 `main`）。
- **GitHub 遠端與 Pages**：**尚未建立／尚未推送**（嚴守新 App 首發 GH 單線解耦規範，交由常駐窗口「**GH 發布員**」依序建倉 `peterkuo/mahjong-solitaire`、推送 `main`、啟用 GitHub Pages `main` 根目錄、驗收 `https://peterkuo.github.io/mahjong-solitaire/` 並投遞 `directory-queue`）。
- **英文 About 建議**：`Ad-free Mahjong Solitaire with large high-contrast 3D SVG tiles, six classic layouts, guaranteed solvable deals, and full offline support.`
- **Local 測試清單**：已透過 `catalog.mjs --add mahjong-solitaire` 與 `--refresh` 登記。

## 待實機驗證與下一步
- **實機待測**：iPhone / iPad Safari 與 Android Chrome 加入主畫面、離線單檔開啟、鎖屏切回音效與放大拖曳手感。
- **下一步**：
  1. 由「GH 發布員」單線建倉、推送、啟用 Pages 與登記公開清單 `webApps`。
  2. Beta 轉正前補齊全 18 語系 `GAME_I18N` 並執行 5 角色黑盒假人驗貨。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T17:27:37.488Z
- **GitHub 儲存庫**：https://github.com/peterkuo/mahjong-solitaire（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/mahjong-solitaire/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs mahjong-solitaire --sync --queue` 投遞至 `webApps` 待合批收錄。

- 2026-12-27 (v002): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
