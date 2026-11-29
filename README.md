# 可爾必思 CALPIS｜青春星河（v2）

## 這版改了什麼
- 修正：「星星拍貼」整頁點不動（區塊放在 `<main>` 外面，被蓋住了）。
- 水籤改成一天一張：點星星不再送水籤。到「星星水池」親手把籤紙拖進水池，泡在水裡字才會浮現，浮現完點一下打開來讀、收藏。
- 每個月都有限定拍貼框（1–12 月各一款），只有當月能用。
- AI 專屬貼紙：輸入一句話生成貼紙，可以拖曳、縮放、旋轉，放在拍貼上任何位置。

## 部署
- **只看畫面、不用 AI**：把 `index.html` 拖進 https://app.netlify.com/drop 就可以。這時 AI 貼紙會用「離線文字貼紙」代替。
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
