# Mahjong Solitaire (`mahjong-solitaire`) 專案規則

此為獨立的 GitHub Pages 靜態 Web App，位於 `C:\projects\webApp\mahjong-solitaire`（分支 `main`，獨立 Git 儲存庫）。先讀相鄰 `../webapp-kit/AGENTS.md` 及其共用章節；無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。用繁體中文（台灣）溝通。

- 每次施工先依共用開工流程檢查規範更新，再依固定順序讀本專案 `README.md` → `docs/HANDOFF.md` → `docs/KNOWLEDGE.md` → `docs/RIGHTS.md` 與 Git 工作區；預設嚴格隔離不讀其他專案。
- 版號格式：`v001`（頁首顯示 `v001 · Beta by TaiOne`，`version.js` 嚴格保持 `const RELEASE = 'v001';`）。
- 瀏覽器／清單開啟自動查版，主畫面安裝版於「？」按「檢查更新並安裝」手動更新；`offline.html` 固定版本離線可用。
- 本專案為**單人麻將配對益智遊戲**（Mahjong Solitaire / Shanghai 規則），非四人台灣麻將牌局（`MAHJONG-GAME-SPEC.md` 適用於四人打牌／胡碰槓吃對戰；本案僅維持獨立單人解謎體驗）。
- 類別歸屬：**(B) 文化／各國經典遊戲**（不標記 `data-region` 硬地區限制）。
- **Beta 期範圍**：UI 提供繁體中文（`zh-TW`）與英文（`en`）完整遊戲字串，共用殼層 `locales.js` 保留全 18 語系（非 `zh-TW` 語系之遊戲內文暫回退英文）；`tools/directory-names.json` 已填妥全 18 語系公開目錄名稱。轉正前須補齊全 18 語系遊戲字串並通過 5 角色黑盒假人驗貨（Persona QA）。
- **GH 單線解耦**：首發建倉、推送、Pages 啟用與投遞 `directory-queue` 統一由常駐窗口「GH 發布員」處理；個別開發對話不得自行 `gh repo create`。

## 常用指令

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
node ../webapp-kit/tools/stability-lint.mjs mahjong-solitaire
node ../webapp-kit/tools/stability-smoke.mjs mahjong-solitaire
```
