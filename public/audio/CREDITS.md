# 音效與音樂來源

目前所有音效和背景音樂都是程式即時合成的暫代版本（`src/audio/synth.ts`、`src/audio/music.ts`）。

要換成錄製的音檔：
1. 把檔案放進這個資料夾（mp3、ogg、wav 都可以）。
2. 在 `manifest.json` 登記，例如 `{ "doorbell": "doorbell.mp3", "bgm_shop": "shop.mp3" }`。
3. 在下面記錄來源網址與授權。

可替換的名稱：click、pickup、drop、paper、ribbon、sparkle、levelup、doorbell、bookOpen、bookClose、page、
score_okay、score_satisfied、score_delighted、score_masterpiece、ambience、bgm_shop、bgm_workbench。

| 檔案 | 來源 | 授權 |
|---|---|---|
