# 點點星河｜可爾必思 CALPIS

## 這版改了什麼
- 修正：「星星拍貼」整頁點不動（區塊放在 `<main>` 外面，被蓋住了）。
- 水籤改成一天一張：點星星不再送水籤。到「星星水池」親手把籤紙拖進水池，泡在水裡字才會浮現，浮現完點一下打開來讀、收藏。
- 每個月都有限定拍貼框（1–12 月各一款），只有當月能用。
- AI 專屬貼紙：輸入一句話生成貼紙，可以拖曳、縮放、旋轉，放在拍貼上任何位置。

## 每週限時挑戰（小遊戲）
- `games.html` 有六個遊戲，每週一 00:00（台灣時間）輪換一個：大隊接力 → 可爾必思攤位 → 水玉接接樂 → 合成大水玉 → 水玉節奏 → 一瓶分五杯，從 2026/11/30 那週開始。
- 輪替順序寫在 `index.html` 的 `ROT` 和 `netlify/functions/leaderboard.mjs` 的 `GAMES`，兩邊要一起改。起始週是 `ROT0`。
- 主網站的「每週挑戰」分頁用 iframe 嵌入 `games.html?only=遊戲代號`，只顯示本週的遊戲。後台只收本週遊戲的成績。
- 遊戲不送星星代幣。每週全台排行榜前三名可獲得可爾必思「兩瓶 77 折」優惠券（存在「我的頁面」）。
- 排行榜後台：`netlify/functions/leaderboard.mjs`，成績存在 Netlify Blobs（Netlify 內建，不用另外開資料庫）。
  - 每人每個遊戲只保留本週最佳成績；大隊接力是時間越短越好。
  - 以台灣時間計算，週一 00:00 開始、週日 23:59 結算；下週一玩家打開遊樂場時，自動領取上週前三名的優惠碼。
  - 部署在 Netlify 上時排行榜顯示「● 即時」；直接打開檔案或拖拉上傳（沒有雲端函式）時，自動改用「展示資料」。
  - 可以在 Netlify 環境變數設定 `COUPON_SECRET`（任意一串字），讓優惠碼更難被猜到。
- 要改遊戲，直接改 `games.html`；它也可以單獨打開來玩。

## 北斗七星
- 每顆星會記住是幾月點亮的，1–12 月各有不同顏色，下方有圖例。

## 部署
- **一定要上傳的檔案**：`index.html`、`games.html`、`package.json`、`netlify.toml`、`netlify/functions/` 整個資料夾（`node_modules` 不用上傳）。
- **只看畫面、不用 AI**：把整個資料夾（至少 `index.html` 和 `games.html`）拖進 https://app.netlify.com/drop 就可以。這時 AI 貼紙會用「離線文字貼紙」代替。
- **要真的 AI 生成貼紙**：AI 需要 `netlify/functions/sticker.mjs` 這個雲端函式，拖拉上傳不會啟用它，要用以下其中一種方式部署整個資料夾：
  1. GitHub ＋ Netlify：把整個資料夾放進 GitHub，Netlify「Import from GitHub」。
  2. Netlify CLI：在資料夾裡執行 `npx netlify-cli deploy --prod`。
- 然後到 Netlify：Site configuration → Environment variables，新增 `OPENAI_API_KEY`（OpenAI 的 API 金鑰），重新部署一次。
- 費用：使用 OpenAI 圖片模型 gpt-image-1（低畫質），每張大約新台幣 0.3–1 元，建議在 OpenAI 後台設定每月花費上限。

## 安全
- 金鑰只放在 Netlify 的環境變數，不會出現在網頁裡。
- 前端和雲端函式都會擋掉不適合的字詞，OpenAI 也會自動審查圖片內容。

## 展示用按鈕
- 星星水池收藏後：「展示用：跳到明天」可以再抽一張。
- 星星拍貼最下方：「切換月份」可以看每個月的限定框。
