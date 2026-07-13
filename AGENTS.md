# Codex 開發交接指示

## 專案目標
建立 LINE MINI App／LIFF 員工端、管理端 Web、客戶唯讀入口與 PostgreSQL 後端，支援 100 案場、200 位保全員。

## 已鎖定的產品決策
- 離線：使用者在線載入當班巡檢包後，斷網期間可暫存；回前景且恢復連線後同步。
- 軌跡：只連接打卡、QR 掃描及異常事件位置，不做背景連續 GPS。
- 裝置：員工 BYOD，裝置識別僅作風險訊號。
- QR：靜態、不可猜測點位 token、伺服器數位簽章、後端再次驗證。
- 出勤：Excel／CSV／PDF 匯出，不串接舊 ERP，不計算最終薪資。
- 客戶入口：唯讀、案場範圍隔離、預設遮罩員工個資。
- 照片：重要巡檢點必拍；異常事件原則必拍。
- 保存：出勤至少五年；巡檢證據預設五年，可依契約延長並支援 Legal Hold。

## 不可破壞的工程原則
1. 打卡、巡檢、異常及稽核事件採 append-only，不得覆寫原始紀錄。
2. 已發布路線版本不可修改。任何點位、順序或規則異動均建立新版本。
3. 已開始勤務不得自動切換路線版本。
4. 所有客戶、區域及案場資料範圍均由後端檢查，不得只靠前端隱藏。
5. 離線事件以 UUID 作冪等鍵，收到逐筆 ACK 前不得從本機刪除。
6. LINE 原始 token 必須在後端驗證；前端解析出的 userId 不可信。
7. 私鑰、Channel Secret、資料庫密碼不得進入 Git。
8. 地圖連線必須標示為「掃描點軌跡」，不得宣稱是實際連續移動路徑。

## 初始技術架構
- Next.js App Router + TypeScript
- PostgreSQL；第一階段使用 SQL migration 與 `postgres` 驅動
- API Route 作為模組化單體 API
- IndexedDB 作為 LIFF 前端事件佇列（後續工作）
- 物件儲存用於照片（後續工作，介面需可替換）

## 開發順序
1. 完成巡檢點及路線管理 CRUD、權限骨架、路線發布版本化。
2. 完成員工、案場與班表主檔。
3. 完成 LINE 綁定及後端 token 驗證。
4. 完成 LIFF 巡檢包、IndexedDB 佇列及冪等同步。
5. 完成打卡、重要點照片及異常事件。
6. 完成管理即時總覽、客戶入口與報表。
7. 補齊稽核、保存、Legal Hold、監控及安全測試。

## 開發指令
```bash
cp .env.example .env.local
docker compose up -d db
npm install
npm run db:migrate
npm run dev
```

提交前執行：
```bash
npm run lint
npm run typecheck
npm test
npm run build
```
