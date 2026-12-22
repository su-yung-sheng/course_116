# 🎬 廣告工作站

**我的創意廣告 · 15 秒基本任務，30 秒進階挑戰。** 獨立版排六節課，學期版排在第 1～8 週。兩版共用 W0～W5，時間分配見[站內手冊](docs/manual.html#part4)。

學期版第 5 週在 W2 之後先存分鏡草稿，第 6 週沿用同一份 W3 拍攝。W0～W5 看完成狀態，不計星。示範影片由老師播放，學生頁只有 Gemini 會開啟外站。兩版都要自己在剪輯軟體匯出影片，並上傳學校雲端。

🌐 線上試用：完整版 https://su-yung-sheng.github.io/course_116/ad_studio/ ・腳本過關站（教師端）https://su-yung-sheng.github.io/course_116/ad_studio/script_gate/teacher.html

📦 原始碼：https://github.com/su-yung-sheng/course_116/tree/main/ad_studio （放在 course_116 repo 的子資料夾；整個 repo 的「Code → Download ZIP」會連其他單元一起下載，只要 ad_studio 資料夾即可）

| | 完整版廣告工作站（根目錄） | 腳本過關站（`script_gate/`） |
|---|---|---|
| 做什麼 | W0 賞析與助教 → W1 主題與反差 → W2 三句文案 → W3 試拍、分鏡與實拍 → W4 配樂與剪輯 → W5 評審與交件（含 AI 評審助教） | 老師訂規定（可上傳範本請 AI 產生）→ 學生送劇本／腳本 → 後端 AI 判斷通過／再修改 |
| 學生入口 | `index.html` | `script_gate/index.html` |
| 老師入口 | `teacher.html`（使用說明） | `script_gate/teacher.html` |
| AI | 網站不連 AI：幫學生寫好提示詞，複製到學校的 AI 工具（預設 Gemini 教育版，可設定） | 後端（Google Apps Script）呼叫 Claude API，預設 `claude-haiku-5-5` |
| 費用 | 免費 | 付費（老師自己的 Claude 金鑰，有每日 token 上限） |
| 需要部署 | 不用，打開就能用 | 要部署後端，見 `script_gate/backend/部署說明.md` |
| 📖 站內手冊 | [完整版與配樂曲目表](docs/manual.html) | [腳本過關站與部署說明](script_gate/docs/manual.html) |
| 📘 詳細說明 | [`docs/完整版_使用說明.md`](docs/完整版_使用說明.md) | [`script_gate/docs/腳本過關站_使用說明.md`](script_gate/docs/腳本過關站_使用說明.md) |

- 完整版：學生只填暱稱，進度存在瀏覽器，可下載／匯入進度檔；已有片長設定的進度沿用原版本。詳見[六節課安排](docs/完整版_使用說明.md#4-課程安排)。
- 腳本過關站：作業代碼＋班級座號送件、每人次數上限、同一份腳本不重評、試評校正、結果匯出 CSV；AI 判斷有安全疑慮會標「需要老師看」。

## W4 配樂與剪輯

[開啟 W4](index.html#W4) · [36 首配樂與下載對照表](media/music/README.md)

本次由 Codex 協作擴充 W1 十二種風格及 W4 配樂庫。每首有 15／30 秒兩版。可將自己的影片搭配推薦曲、反差曲和本機音樂試聽，記下卡點後在 iMovie 或 Shotcut 剪輯。本次由 Codex 協作加入 W2 三句同步預覽、六種字幕樣式、卡點對齊、逐句複製與 SRT 下載。iMovie／Shotcut 六步操作圖解和本機成片檢查也在 W4。第 5 節照 ① 選音樂、排字幕 → ② 看圖解剪片 → ③ 檢查成片做完。進度檔不含自備影音，請另外備份。

## W5 評審、交件與教師評分

本次由 Codex 協作加入交件缺項定位與 [教師百分制評分工具](grade.html)。W5 只做自評、同學試看、評審、修正和交件。改文案會提醒複查，交件請用正式說明卡 PNG 和最新成片，草稿留給自己。老師從 [教師說明](teacher.html#grading-info) 進入評分工具，離開前請下載 JSON 備份及 CSV 成績表。

## 想用 AI 幫你修改？

把這個 repo 的網址（或「Code → Download ZIP」下載的壓縮檔）交給你的 AI 助手，並請它**先讀 `AGENTS.md`**。
那一頁寫了檔案地圖、改完要做什麼，以及不能做的事（例如不能把金鑰寫進檔案）。

## 授權

改編自 SuYungSheng《course_116 資訊科技課程系統》單元四，以
[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh_TW) 授權，詳見 `LICENSE`。
可以自由使用、改編；請註明出處與你改了什麼、不可商用、再分享請用相同授權。
