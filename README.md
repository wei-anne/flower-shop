# 安妮花店 Annie's Floral Shop

網頁版療癒花店小遊戲。企劃規格見 [docs/SPEC.md](docs/SPEC.md)。

線上試玩：https://wei-anne.github.io/flower-shop/

手機（尤其 iPhone）建議用 Safari「分享」→「加入主畫面」，從主畫面圖示開啟就能全螢幕橫向遊玩。Android 和 iPad 進門時會自動切換全螢幕，設定裡也有「全螢幕」按鈕。

## 開發

```sh
npm install
npm run dev        # 開發伺服器（--host：同網路的手機、平板也能連）
npm test           # 單元測試
npm run build      # 型別檢查＋正式版建置
npm run preview    # 預覽正式版（網址為 /flower-shop/）
node tools/e2e.mjs # 瀏覽器互動測試（需先啟動開發伺服器於 5173 埠，使用本機 Chrome）
```

本機測試網址（`npm run dev` 之後）：

- 電腦：http://localhost:5173/
- 同一個 Wi-Fi 的手機、平板：`http://<電腦的區網 IP>:5173/`（啟動時終端機會列出 Network 網址）
- 正式版預覽（`npm run build && npm run preview`）：http://localhost:4173/flower-shop/

本機和正式網址的存檔是分開的，在本機玩的進度不會出現在正式網址。

方便測試的網址：

- 解鎖全部花材和包裝，直接進工作台：http://localhost:5173/?screen=practice&level=11
- 所有花材與花色總覽：http://localhost:5173/tools/gallery.html

開發用網址參數（只在開發伺服器有效）：

- `?level=11`：用指定等級預覽解鎖內容（不會存檔）
- `?screen=hub|practice|order|tutorial`：直接進入指定畫面
- `?demo=arrange|wrap|done`：載入示範花束並跳到指定步驟
- `&wrap=<包裝紙id>&ribbon=<緞帶id>`：搭配 demo 指定包裝

## 宣傳素材

`promo/` 內有遊戲縮圖（16:9、方形）、遊戲截圖和簡介文字（`promo/簡介.md`）。

## 部署

推上 `main` 後，GitHub Actions（`.github/workflows/deploy.yml`）會跑測試、建置，並發布到 GitHub Pages。

## 目前進度

- [x] M1 工作台原型：程式繪製的 15 種花材、綁點拖曳、前後層、換色、復原、包裝與緞帶、完成展示、命名並存進作品集（本機存檔）
- [x] M2 遊戲循環：接單、評分、成熟度、解鎖、新手教學
- [x] M3 圖鑑與沈浸感：作品圖鑑、花語圖鑑、翻書動畫、音效與音樂、開場與店內場景
- [ ] M4 帳號與雲端存檔（這一版不做）
- [ ] M5 美術升級（AI 插圖替換）
