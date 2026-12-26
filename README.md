# 遠行手帖

## 這次部署錯在哪？

你原本的命令 `npx wrangler deploy` 是部署 Worker；專案原本放的是 Pages Function，所以 Cloudflare 不知道怎麼一起部署。現在程式已改成 Worker 靜態網站，保留同一條命令。

## Cloudflare 設定

1. **Deploy command** 保持 `npx wrangler deploy`。
2. 到 Cloudflare 專案的 **Settings → Variables and Secrets**，新增加密變數：名稱填 `AVIATIONSTACK_ACCESS_KEY`，值填 Aviationstack API key。
3. 再按一次 **Deploy**。

設定完成後，網站會在 Worker 網址提供；`worker.js` 只會把 API key 用在航班查詢。不要把 key 貼到網頁程式裡。

## iPhone

用 iPhone Safari 開啟網站，點「分享」→「加入主畫面」。

## 航線

自動查詢使用 Aviationstack 目前查得到的航班資料，不會拿旅程日期去查歷史班表。因此，用免費方案查過去的旅程可能找不到；這不代表航班號本身不能用。查到時會顯示資料日期。如果查不到，把航班號記下來，再於「航班／路線」填 `TPE → NRT` 這種機場代碼，地球仍會畫出路線。

每趟旅行的去程和回程分開記：各自填日期、航班號和機場路線。例：1/24 `TPE → NRT` 去程；1/28 `KIX → TPE` 回程。回程機場不用和去程相同。之前存過的旅程仍會顯示；新表單會分開保存兩段航班。
