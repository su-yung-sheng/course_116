# 🎬 30 秒廣告工作站

國中資訊科技：**好好用 AI，拍一支 30 秒（或 15 秒）廣告**。兩個作品放在同一個 repo：

🌐 線上試用：完整版 https://su-yung-sheng.github.io/course_116/ad_studio/ ・腳本過關站（教師端）https://su-yung-sheng.github.io/course_116/ad_studio/script_gate/teacher.html

📦 原始碼：https://github.com/su-yung-sheng/course_116/tree/main/ad_studio （放在 course_116 repo 的子資料夾；整個 repo 的「Code → Download ZIP」會連其他單元一起下載，只要 ad_studio 資料夾即可）

| | 完整版廣告工作站（根目錄） | 腳本過關站（`script_gate/`） |
|---|---|---|
| 做什麼 | W0 我的廣告助教 → W1 決定主題 → W2 三句文案 → W3 拍攝重點 → W4 配樂 → W5 剪輯與評審（含 AI 評審助教） | 老師訂規定（可上傳範本請 AI 產生）→ 學生送劇本／腳本 → 後端 AI 判斷通過／再修改 |
| 學生入口 | `index.html` | `script_gate/index.html` |
| 老師入口 | `teacher.html`（使用說明） | `script_gate/teacher.html` |
| AI | 網站不連 AI：幫學生寫好提示詞，複製到學校的 AI 工具（預設 Gemini 教育版，可設定） | 後端（Google Apps Script）呼叫 Claude API，預設 `claude-haiku-5-5` |
| 費用 | 免費 | 付費（老師自己的 Claude 金鑰，有每日 token 上限） |
| 需要部署 | 不用，打開就能用 | 要部署後端，見 `script_gate/backend/部署說明.md` |
| 📘 詳細說明 | [`docs/完整版_使用說明.md`](docs/完整版_使用說明.md) | [`script_gate/docs/腳本過關站_使用說明.md`](script_gate/docs/腳本過關站_使用說明.md) |

- 完整版：學生只填暱稱，進度存在瀏覽器，可下載／匯入進度檔；30／15 秒兩種版本可切換。
- 腳本過關站：作業代碼＋班級座號送件、每人次數上限、同一份腳本不重評、試評校正、結果匯出 CSV；AI 判斷有安全疑慮會標「需要老師看」。

## 想用 AI 幫你修改？

把這個 repo 的網址（或「Code → Download ZIP」下載的壓縮檔）交給你的 AI 助手，並請它**先讀 `AGENTS.md`**。
那一頁寫了檔案地圖、改完要做什麼，以及不能做的事（例如不能把金鑰寫進檔案）。

## 授權

改編自 SuYungSheng《course_116 資訊科技課程系統》單元四，以
[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh_TW) 授權，詳見 `LICENSE`。
可以自由使用、改編；請註明出處與你改了什麼、不可商用、再分享請用相同授權。
