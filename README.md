# 安妮花店 Annie's Floral Shop

網頁版療癒花店小遊戲。企劃規格見 [docs/SPEC.md](docs/SPEC.md)。

## 開發

```sh
npm install
npm run dev        # 開發伺服器（--host：同網路的手機、平板也能連）
npm test           # 單元測試
npm run build      # 型別檢查＋正式版建置
node tools/e2e.mjs # 瀏覽器互動測試（需先啟動開發伺服器於 5173 埠，使用本機 Chrome）
```

開發用網址參數：

- `?level=11`：用指定等級預覽解鎖內容（不會存檔）
- `?screen=hub|practice|order|tutorial`：直接進入指定畫面
- `?demo=arrange|wrap|done`：載入示範花束並跳到指定步驟
- `&wrap=<包裝紙id>&ribbon=<緞帶id>`：搭配 demo 指定包裝

## 目前進度

- [x] M1 工作台原型：程式繪製的 15 種花材、綁點拖曳、前後層、換色、復原、包裝與緞帶、完成展示、命名並存進作品集（本機存檔）
- [x] M2 遊戲循環：接單、評分、成熟度、解鎖、新手教學
- [ ] M3 圖鑑與沈浸感：作品圖鑑、花語圖鑑、翻書動畫、音效與音樂、開場與店內場景
- [ ] M4 帳號與雲端存檔（Firebase）
- [ ] M5 美術升級（AI 插圖替換）
