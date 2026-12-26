# 遠行手帖

這是一個記旅行的網站。旅程會存在你目前使用的手機或電腦裡。

## 把網站放到 Cloudflare

網站需要連到 GitHub，Cloudflare 才能替你發佈更新。因為自動查航班要一起上傳一個小程式，不能用拖放上傳。照這三步做：

1. 把這個專案資料夾放進一個 GitHub repository。
2. 在 Cloudflare 開 **Workers & Pages**，按 **Create**，選 **Pages**，再按 **Connect to Git**。
3. 選剛才的 repository。設定畫面選 **None**，Build command 留白，Build output directory 填 `.`，然後按部署。

完成後，Cloudflare 會給你一個 `pages.dev` 網址。用 iPhone 的 Safari 打開它，按「分享」→「加入主畫面」，就能像 App 一樣開啟。

## 讓航班號自動查詢

這是選用功能。沒有設定時，仍然可以記下航班號；在「航班／路線」欄填 `TPE → NRT` 這種機場代碼，地球也會畫出路線。

若要讓航班號自動查資料，請在 Cloudflare Pages 專案裡開 **Settings → Variables and Secrets**，新增一個加密變數：

- 名稱：`AVIATIONSTACK_ACCESS_KEY`
- 值：你在 Aviationstack 取得的 API key

按保存後重新部署。API key 只給航班查詢功能使用，不會放進網頁程式碼。

## 旅程存在哪裡？

旅程存在目前這台裝置的瀏覽器。換手機或清除 Safari 網站資料後，紀錄不會自動帶過去。
