# course_116 · 116 學年度九年級資訊科技課程系統

九年級資訊科技闖關學習網站。延續 [course_115](https://github.com/su-yung-sheng/course_115) 的架構：
**一個 repo、一套 `shared/`，服務上下兩個學期**；兩學期資料夾結構相同，差別只在 `config.js` 與 `content/`。

- 總入口 `index.html`（依日期倒數 3 秒導向，可取消；`?term=11601` 直接進、`?stay` 停留）
- 上學期 `11601/hub.html`
- 下學期 `11602/hub.html`

---

## 📚 116-1 上學期有哪些課

| 單元 | 頁面 | 課本 | 星數 | 內容 |
|---|---|---|---|---|
| 💾 一 數位時代 | `digital/` | 第 1 章 | 24 | 二進位、文字、聲音、影像四個互動實驗站，每課 🧪 實驗任務＋✅ 快速檢核（[unforte_114](https://github.com/byte-core-su/unforte_114) 移植） |
| 🐍 二 進入 Python 的世界 | `python.html` | 第 2 章 | 30 | 「畢旅籌備處」10 關 × 3 題：⭐ 看懂再改 → ⭐⭐ 引導（開下一關）→ ⭐⭐⭐ 自己完成（**瀏覽器內執行＋測資自動評分**）；情境內容檢查、🌐 變數英文小幫手、📚 語法小抄 `pyref.html`（三段式設計參考 [teacheryimei/course115-1](https://github.com/teacheryimei/course115-1)，經原作者同意） |
| 🖥️ 三 系統平臺大冒險 | `platform.html` | 第 3 章 | 24 | 「🔧 手機怎麼了？」8 件事，三星三階＋🧪 實驗站：平臺組合機、五大單元傳令兵、記憶體調度、組電腦、作業系統管家、電腦急診室、雲端披薩店、嵌入式積木 |
| 🧩 跨單元任務 | `quest.html` | 跨章 | 12 | 四條任務 × 三次來回（📷 班遊照片、🔢 畢業倒數小工具、💬 畢業留言牆、🎙️ 錄音祝福）：單元一手算 → 單元二寫成 App → 單元三碰到手機的限制做決定；做完前面的就開，不看日期 |
| 💡 5016B 專題 | `5016b.html` | 跨章 | 15 | AIoT 智慧教室守護站：取樣、if 警示燈、節能風扇、資料上雲端、專題成果卡（每節 3⭐，預測錯越少星越多） |

**📱 學期主線「我的手機」（方案 B）**：三個單元＋任務串成一支模擬手機的故事 —— 數位時代＝內容（存進手機的回憶檔案）、Python＝工具（裝進手機的 App）、系統平臺＝平台（🔧 手機怎麼了？八件事）。闖關地圖最上面是手機卡、`mypc.html` 是「我的手機」頁，各單元頁上方有主線橫幅。設計見 [docs/07](docs/07_我的第一台電腦_整合設計.md)、[docs/13](docs/13_上學期劇本與數值.md)、[docs/18～20](docs/20_任務引擎.md)。

## 📚 116-2 下學期有哪些課

| 單元 | 頁面 | 課本 | 星數 | 內容 |
|---|---|---|---|---|
| 🎬 四 多媒體專題：30 秒廣告 | `media.html` | 3下 第 1 章＋AI 素養 | 30 | **好好用 AI**：概念闖關 ＋ 看示範（手法拆解）＋ 🤖 AI 素養六關（改編自 Day of AI）＋ 廣告工作站（決定主題 → 三句文案 → 拍攝重點 → 配樂 → 剪輯，每步附 AI 提示詞與使用紀錄） |
| 🌐 五 網路世界 | `network.html` | 3下 第 2 章 | 30 | 10 個遊戲：網路線材、封包快遞、IP 與 IPv6、網址拆解、無線網路、網速計算… |
| 🏁 課堂挑戰／🎓 總複習 | `challenge.html`、`review.html` | 全學年 | — | 老師投影的小組搶答（🎲 隨機出題、計分排名）；會考前上下學期混合抽題 |
| 🗂️ 六 進階資料處理 | `unit6.html` | 3下 第 3 章 | 45 | **一張課程小卡包三部分**：① 資料偵探（大數據、資料清理、ODF 與壓縮、密碼入門）② 試算表實作（SUM／AVERAGE／COUNTIF **公式自動評分**，附 📊 函式小抄 `sheetref.html`）③ 密碼特務（不寫程式、**🎲 每次隨機出題**，2⭐ 開下一關） |
| 💡 5016B 守護站 2.0 | `5016b.html` | 跨章 | 15 | 選無線技術、私有 IP、封包重送、加密上傳、連網小幫手成果卡（每節 3⭐） |

完整規劃（關卡表、計星規則、建議週次）：**[docs/01_課程規劃.md](docs/01_課程規劃.md)**

## 📄 文件

| 主題 | 檔案 |
|---|---|
| 課程規劃（兩學期各單元＋5016B 的關卡與計星） | [docs/01_課程規劃.md](docs/01_課程規劃.md) |
| 系統架構、進度 API、接回 Firebase 的步驟 | [docs/02_系統架構.md](docs/02_系統架構.md) |
| Python 評分規格（測資寫法、錯誤翻譯機） | [docs/03_Python評分規格.md](docs/03_Python評分規格.md) |
| 設計系統（配色規則、共用元件、頁面骨架） | [docs/04_設計系統.md](docs/04_設計系統.md) |
| 安全性（答案只在驗證伺服器、練習模式、防使用者腳本／F12 的三層對策） | [docs/05_安全性.md](docs/05_安全性.md) |
| 🔐 驗證伺服器部署（Google Apps Script） | [server/README.md](server/README.md) |
| 🐍 Python 畢旅籌備處（和闖關網站分開，給其他老師和他們的學生） | [pylab/README.md](pylab/README.md)　學生：`/pylab/`　老師試用、回報：`/pylab/teacher.html` |
| 108 課綱對照（每一關的學習內容、學習表現代碼） | [docs/06_課綱對照.md](docs/06_課綱對照.md) |
| 📱 116-1 方案 B「我的手機」：整合設計、四條任務、劇本與數值、課本對照、開放規則、手機頁、任務引擎 | [docs/07](docs/07_我的第一台電腦_整合設計.md)、[08～11](docs/08_任務設計_班遊照片.md)、[13](docs/13_上學期劇本與數值.md)、[14](docs/14_課本對照.md)、[18](docs/18_任務開放規則與落後補救.md)、[19](docs/19_我的手機頁與手機卡.md)、[20](docs/20_任務引擎.md) |

## ☁️ 進度：本機版 → 雲端版（Firebase）

- **雲端版已做好**（2026-12-09，照 course_115 的作法）：學校 Google 帳號登入、名冊帶出班級座號、星星和收據存 Firestore，還原卡清掉、換電腦一登入就拿回來。兩學期共用，頁面不用改。
- **要切換**：老師建好 Firebase 專案（約 20 分鐘），把設定填進 `shared/store.js` 的 `FIREBASE`、發布 `shared/firestore.rules`、在 `shared/roster.html` 貼名冊。步驟見 [docs/02 的「老師要做的」](docs/02_系統架構.md)。
- 沒填設定之前、以及 localhost 預覽和所有測試，都是本機版（localStorage，登入填班級座號姓名）。
- 還沒有教師端：老師看成績用 Apps Script 的過關試算表（`LOG_SHEET_ID`）。

## 🛠️ 改內容看這裡

> 🔒 **有答案的內容一律改 `private/`，改完執行 `node tools/build.mjs`**，它會產生只有題目的 `content/*.js`，和要貼到 Google Apps Script 的 `private/server/`（**兩邊都要更新**，步驟見 `server/README.md`）。
> 公開檔案裡的 `content/*.js` 是自動產生的，**不要直接改**（下次建置會被蓋掉）。`private/` 不會進 Git，**請自己備份**。詳見 `docs/05_安全性.md`。

| 要改什麼 | 改哪支 |
|---|---|
| 單元名稱、星數、稱號（門檻是「平均完成度」%：各單元完成 % 的平均）、Pyodide 位置、備課全開 | `{學期}/config.js` |
| 📅 本週任務的週次表、📚 課綱對照 | `{學期}/config.js` 的 `WEEKS`、`CURRICULUM`（改完課綱跑 `node tools/k12-doc.mjs`） |
| Python 關卡、測資、提示、Scratch 對照（上學期） | `private/11601/content/python.js` → 建置 |
| 密碼特務的關卡與概念小卡 | `private/11602/content/cipher.js` → 建置；出題規則在 `server/61_gen_cipher.js`（網路世界：`server/60_gen_net.js`） |
| 🧪 實驗站的情境與判斷 | `server/40`～`44_labs_*.js`（畫面在 `shared/*-labs.js`） |
| 🔐 驗證伺服器網址 | `{學期}/config.js` 的 `VERIFY_URL`（兩學期填一樣） |
| 互動遊戲的題目與說明 | `private/11601/content/platform.js`、`private/11602/content/{media,network,data}.js` → 建置 |
| 試算表關卡的資料與公式 | `private/11602/content/sheet.js` → 建置 |
| 專題工作站的步驟與檢核項目 | `private/11602/content/media.js` 的 `MEDIA_STEPS` → 建置 |
| 5016B 檢核的正確選項與解說 | `private/{學期}/lab.js` → 建置 |
| 5016B 五節內容（題目、選項、模擬器） | `{學期}/5016b.html` 裡的 `SECTIONS`（不放答案） |
| 單元一快速檢核的對錯與提示 | `private/11601/digital/review.json` → 建置 |
| 全站配色（單元色、步驟色、共用元件） | `shared/theme.css`，規則見 `docs/04_設計系統.md` |

建置（需要 Node.js 18 以上）：

```
node tools/build.mjs          ← 在 repo 根目錄；讀 private/，寫出公開的題目檔＋private/server/（伺服器整包）
```

## 🔍 本機預覽與測試

```
node tools/dev-server.mjs         ← 在 repo 根目錄，開 http://localhost:8116/（含本機模擬的驗證伺服器）
```

不要直接雙擊 HTML：`file://` 下 Web Worker 會被擋，Python 引擎起不來。

自動測試（Playwright；CDN 會導到本機檔案，不需要連網）：

```
cd tests
npm install
npx playwright install chromium
npm test          ← 完整（約 20 分鐘）
npm run quick     ← 快速：洩漏掃描、伺服器驗證、亂猜模擬、導覽、錯誤頁、實驗站、課堂挑戰、無障礙（約 4 分鐘）
```

`npm test` 第一步是 `leak_scan.mjs`：把 `private/` 裡的正解、解說、提示、標準公式逐段拿去比對公開檔案（網站＋`server/` 程式），並檢查公開題目檔沒有答案欄位，發現就失敗 —— **推送前跑一次**。
接著 `test_server.mjs` 直接用作弊的方式打伺服器（沒答完就結算、❤️ 用完繼續、亂送資料、收據簽章）。測試用 `tools/gas-mock.mjs` 在測試程式裡模擬伺服器，實驗站的解題器可以偷看伺服器的情境（學生的網頁看不到）。

涵蓋：上學期 10 關 Python 參考解答都拿 3⭐、11 種「不該滿分」的寫法被擋下、12 種錯誤翻譯、無窮迴圈會被砍掉且引擎自動恢復；
所有三星三階關卡（系統平臺、網路世界、資料偵探、概念闖關、AI 素養、密碼特務）由解題機器人一階一階打到 3⭐，每一階亂猜過關機率 < 1%（`guess_sim.mjs`，48 關）；23 個 🧪 實驗站做錯會被擋下並說明；密碼特務 6 關由解題機器人照畫面題目作答全部通關、驗證每次題目不同、愛心歸零；試算表公式計算與 5 關評分（含寫死數字被擋、資料清理）；
30 秒廣告工作站五個步驟（含看示範、AI 前導關）；兩學期 5016B 十節的預測檢核與成果卡；單元一進度掛鉤；12 個頁面和所有實驗站在手機寬度沒有橫向捲動；課堂挑戰（搶答、鎖題、重新整理續玩、排名）、會考前總複習、本週任務、徽章、單元學習卡、進度下載提醒；axe-core 掃 40 個畫面 0 個無障礙問題；連不上伺服器時的練習模式（`test_offline.mjs`）。

## 📄 授權

同 course_115：**CC BY-NC-SA 4.0**。翰林課本內容不在授權範圍內（註解裡的頁碼只是備課對照）。
單元一的互動頁面來自 byte-core-su/unforte_114。
