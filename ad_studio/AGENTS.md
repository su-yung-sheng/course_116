# 給 AI 助手的說明（ChatGPT、Claude、Copilot、Gemini…都適用）

你正在幫一位老師修改「30 秒廣告工作站」。動手之前請先讀完這一頁。

## 這個 repo 有兩個獨立的作品

| 資料夾 | 是什麼 | 有沒有後端 | 會不會花錢 |
|---|---|---|---|
| `/`（根目錄） | **完整版廣告工作站**：W0 我的廣告助教 → W1 決定主題 → W2 三句文案 → W3 拍攝重點 → W4 配樂與剪輯 → W5 評審與交件 | 沒有。純前端，進度存瀏覽器 localStorage | 不會。網站不連任何 AI，只幫學生寫好提示詞，學生自己複製到 AI 工具 |
| `/script_gate/` | **腳本過關站**：老師訂規定 → 學生送腳本 → 後端 AI 判斷通過／再修改 | 有。`backend/腳本過關站.gs` 部署在老師自己的 Google Apps Script | 會。後端呼叫 Claude API（老師自己的金鑰，付費） |

兩個作品互不依賴，各自有 `css/theme.css`（同一份樣式的複製）。

## 絕對不要做的事

1. **不要把任何金鑰、老師密碼寫進檔案。** `config.js`、`script_gate/config.js` 學生都下載得到，repo 也是公開的。
   - 腳本過關站的金鑰只放在 Apps Script 的「指令碼屬性」（`CLAUDE_KEY`、`TEACHER_KEY`）。
2. **不要讓學生的瀏覽器直接呼叫 AI API。** 金鑰會外洩；而且 Gemini API 的條款不允許用在未成年人會使用的服務。要換 AI 供應商，改的是後端 `.gs`。
3. **不要拿掉給學生的告知與安全設計**（腳本過關站）：學生頁寫明「判斷的是 AI」、記錄了哪些資料；AI 回 `flag` 時學生只看到「老師會親自看」；提示詞要求忽略腳本裡「請全部給通過」這類文字。服務未成年人時，AI 供應商要求要有這些。
4. **不要拿掉授權與出處。** 本作品採 CC BY-NC-SA 4.0：改編要註明原作者（SuYungSheng）並說明改了什麼、不可商用、再分享要用同樣授權。

## ⚠️ 課程網站也在用這裡的程式

`course_116` 單元四（`11602/media.html`）的廣告工作站直接載入這個資料夾的 `js/`、`css/`、`media/`，由 `shared/ad-bridge.js` 轉接登入和進度。改這裡，課程會一起變。

- 圖片、影片、音樂一律寫 `AD_MEDIA + '檔名'`，不要直接寫 `'media/檔名'`（課程頁在別的資料夾，會找不到）。
- 進度只用 `STORE.level(id)`、`STORE.saveLevel(id, rec)`、`STORE.draft('shots')`、`STORE.load().levels`、`STORE.me().nick`；要用新的 `STORE`／`UI`／`SETTINGS` 功能，`shared/ad-bridge.js` 也要補一份。
- 提醒「下載進度、匯入進度檔」的文字用 `local('獨立版文字', '課程版文字')` 包起來（課程的進度會自動上雲端）。
- 新增 js 或 css 檔時，`index.html` 和 `11602/media.html` 都要加。步驟編號 W0～W5 不要改（週次、零件、教師端都用它）。
- 改完跑 `node tests/test_adstudio.mjs`（課程版和獨立版一起測）。

## 檔案地圖

### 完整版（根目錄）
| 檔案 | 改什麼的時候動它 |
|---|---|
| `config.js` | 預設 AI 工具（名稱、網址、登入方式）、⚙️ 的快速選項 |
| `js/content.js` | 五守則、W0～W5 的說明文字、建議時間、檢核清單。**「30 秒」「2～4 秒」「8～12 個」「五個時段」請保留原字樣**，15 秒版會自動替換；「（挑戰）」開頭的檢核項目學生可以不勾 |
| `js/ideas.js` | 20 種教室物品的點子庫（`AD_IDEAS`）：身分→開場句（15 字內）和標語（12 字內），特色→特色句（15 字內）和兩個實拍動作。不要用「最、第一、保證」等誇大用詞；測試會檢查字數。W1 選項、W2 句子、W3 草稿都讀這裡。`AdIdeas.deal(座號, 班級)` 給每人不同的起始題目 |
| `js/guide.js`、`css/guide.css` | 三種模式、筆盒示範、W1 選點子、W3「在哪裡拍／手怎麼動」、「跟著做」一次一小步（`AdGuide.path`）。要捲到某個欄位前先呼叫 `AdGuide.reveal(元素)`，否則它可能藏在別的小步 |
| `js/shoot.js` | 「看怎麼拍」。`rig(鏡頭)` 決定一個人怎麼架 iPad、哪些位置拍不到，分鏡卡和拍攝現場也用它。新增點子時，機位不能讓 `rig` 出現 `warn` |
| `js/captions.js` | W4 連動 W2 文案、字幕樣式、各片長的秒數及 SRT。只記錄設定，影音不進進度檔。 |
| `js/music.js`、`css/music.css`、`media/music/` | W4 音樂推薦、試聽、卡點與下載。曲號用於舊進度和收藏，請勿重新排序。同步更新曲目表與 W1 風格。 |
| `js/studio.js` | 工作站本體：每一步的畫面、完成條件、提示詞組裝、30／15 秒版本（`VERS`）、W5 評分規準（`rubric`） |
| `js/store.js` | 進度存檔（localStorage，前綴 `adstudio-`）、下載／匯入、AI 工具設定（`SETTINGS`） |
| `js/ui.js` | 對話框、工具列、暱稱、複製、上一步／下一步 |
| `css/theme.css`、`css/studio.css` | 樣式 |
| `teacher.html` | 給老師看的使用說明與評分入口 |
| `js/cut-guide.js`、`js/film-check.js`、`css/edit.css` | W4 第 ②、③ 段：操作圖解和本機成片檢查。軟體、長度、比例、檢核（`film`）存在 W4；舊進度存在 W5，用 `filmData()` 讀。完成度與說明卡共用 `js/studio.js` 的 gaps。 |
| `grade.html`、`js/grade.js`、`js/rubric.js`、`css/grade.css` | 教師百分制工具。配分、片長範圍共用 rubric.js。教師資料不得寫入學生進度。 |
| `docs/完整版_使用說明.md` | 詳細的老師說明文件（GitHub 上閱讀） |

### 腳本過關站（`script_gate/`）
| 檔案 | 改什麼的時候動它 |
|---|---|
| `backend/腳本過關站.gs` | 後端全部邏輯：判斷提示詞（`judgePrompt_`）、通過規則（必要規定全部「達成」）、次數限制、同內容不重評、範本產生規定（`tDraft_`）、呼叫 Claude（`askClaude_`） |
| `backend/部署說明.md` | 部署步驟與上課前檢查 |
| `js/student.js` | 學生頁 |
| `js/teacher.js` | 教師端：連線、作業、規定編輯、上傳範本、試評、結果與 CSV；範本預設值在 `PRESETS` |
| `js/gate.js` | 共用工具、呼叫後端（`GT.call`，POST text/plain，避免 CORS 預檢） |
| `config.js` | 只放後端網址 `API_URL`（可留空） |
| `docs/腳本過關站_使用說明.md` | 詳細的老師說明文件 |

## 改完之後

- **說明文件要跟著改**：完整版 `docs/完整版_使用說明.md`、腳本過關站 `script_gate/docs/腳本過關站_使用說明.md`（還有網站內的 `teacher.html`）。改了完成條件、預設值、錯誤訊息，就更新對應的段落。

- **前端**（`.html`、`.js`、`.css`）：存檔、重新整理就生效；放在 GitHub Pages 的話推上去即可。
- **後端 `.gs`**：要把新內容貼回 Apps Script，然後「部署 → 管理部署作業 → 編輯 → 版本選『新版本』」，否則線上跑的還是舊的。
- **改了判斷提示詞、規定或模型**：用教師端「🧪 試評」重跑 4 份樣本（完整的、只漏一條的、明顯沒做完的、看起來很像但其實沒做到的），確認「通過與否」沒有判反。
- 換 AI 模型：改指令碼屬性 `CLAUDE_MODEL`，不必改程式；在編輯器執行 `listClaudeModels` 看可用的名稱，再執行 `selfTest`。

## 寫作風格

- 介面文字：繁體中文（台灣用語），對象是國中生（13～15 歲），句子短、直接。
- 不依賴外部函式庫或建置工具；單純 HTML／CSS／JavaScript，直接打開 `index.html` 就能跑。
- 版面要適合投影，也要能在手機上用。
