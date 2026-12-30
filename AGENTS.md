# AGENTS.md

給 AI 協作者（和新加入的開發者）的專案說明。玩法與企劃見 [docs/SPEC.md](docs/SPEC.md)，指令見 [README.md](README.md)。

## 專案概要

- 安妮花店 Annie's Floral Shop：橫向網頁小遊戲，支援電腦、平板、手機。
- 技術：Vite + TypeScript、PixiJS 8（花束畫布）、HTML/CSS（UI、圖鑑書）、Web Audio API（音效與音樂皆為程式合成）。
- 沒有後端。存檔在 localStorage（`annies-floral-shop/profile`，見 `src/state/profile.ts`）。
- 部署：GitHub Pages，網址 https://wei-anne.github.io/flower-shop/。`vite.config.ts` 在 build/preview 時 `base` 為 `/flower-shop/`，開發時為 `/`。

## 品質優先順序

1. 畫面精緻、花的風格一致（哈利波特魔法覺醒溫室般的溫暖手繪感）。
2. 音效和背景音樂營造沈浸感。
3. 手機橫向也要順暢、不當機。

## 目錄

| 路徑 | 內容 |
|---|---|
| `src/main.ts` | 啟動、1920×1080 舞台等比縮放、音訊解鎖 |
| `src/game/` | `Game.ts` 畫面切換；教學、選單、評分、作品縮圖 `workImage.ts` |
| `src/workbench/` | 工作台：`bouquet.ts` 資料模型、`BouquetView.ts` Pixi 繪製、`Workbench.ts` 操作 |
| `src/screens/` | DOM 畫面：開場、店內 Hub、接單、結果、設定、`Book.ts` 翻書元件、`Books.ts` 兩本圖鑑 |
| `src/art/` | 程式產生的 SVG 美術（花、包裝、店面、街景、擺飾） |
| `src/audio/` | `synth.ts` 音效、`music.ts` 背景音樂（OfflineAudioContext 預先算好）、`audio.ts` 播放管理 |
| `src/data/` | 花材、花語、包裝、訂單、等級、教學示範花束；調數值改這裡 |
| `src/ui/dom.ts` | `el()` DOM 小工具、`LITE`（觸控裝置）、全螢幕輔助 |
| `public/audio/manifest.json` | 可用錄好的音檔取代任一合成音效，不用改程式 |
| `tools/` | `e2e.mjs` 瀏覽器測試、`shot.sh` 截圖、`gallery.html` 花材總覽 |

## 慣例

- 美術全部是程式繪製的 SVG（路線 C）。新增圖像沿用 `src/art/` 的畫法與配色。
- 花束是 2D 正面視角，以綁點為中心；前後只靠圖層順序，不縮放、不變暗。
- 舞台固定 1920×1080 設計座標，CSS 的位置和尺寸都用這個座標。
- 觸控裝置直拿時，整個遊戲轉 90° 顯示（`<html>` 加 `rotated` class，見 `main.ts` 的 `fitBox`）。指標座標一律用 `toStage()`／`stageAxisX()` 換算，不要直接用 `clientX`。
- 觸控裝置會在 `<html>` 加 `lite` class（`LITE`）。手機上要省記憶體的效果放在 `styles.css` 最後的 `html.lite` 區塊，電腦版不受影響。
- 文字輸入框用 `uprightInput()`（`src/ui/dom.ts`）：轉 90° 時改開不旋轉的輸入視窗，因為系統鍵盤跟著裝置方向。
- 手機字級與觸控尺寸放大集中在 `styles.css` 的 "phones & tablets: readability" 區塊。
- 書本開闔與翻頁用 JS（requestAnimationFrame）驅動，不靠 CSS transition。
- 介面文字為繁體中文，程式註解為英文。

## 驗證

改完至少跑：

```sh
npx tsc --noEmit
npm test
npm run build
node tools/e2e.mjs   # 需先開 dev server：npx vite --port 5173 --strictPort --host 127.0.0.1
```

`e2e.mjs` 目前 55 項全過（`grep -c '^ok'`）。截圖用 `tools/shot.sh <網址路徑> <檔名.png>`，輸出到 `.shots/`。

## 注意事項

- 無頭瀏覽器截圖常拍不到 CSS transition 的終點，必要時改用 JS 驅動或等動畫結束。
- 音效聽不到，只能由使用者實際試聽確認。
- iPhone Safari 記憶體上限低：避免大面積 `backdrop-filter`、SVG feTurbulence 紋理、大型 3D 圖層和全舞台大小的暫存 canvas。
- 不做登入與雲端存檔（M4 暫緩）。
