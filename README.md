# 保全 LINE 巡檢平台

LINE MINI App／LIFF 員工端、管理端 Web 與客戶唯讀入口的初始專案。第一個垂直切片聚焦於「管理人員可在後台建立巡檢點及巡檢路線」。

## 已建立
- 巡檢點及路線管理操作介面骨架
- PostgreSQL 核心 schema
- 巡檢點及路線 API 初版
- 路線發布與不可變版本的領域規則
- LINE 員工端及客戶入口畫面骨架
- Codex 開發交接說明、MVP backlog、CI

## 本機啟動

```bash
cp .env.example .env.local
docker compose up -d db
npm install
npm run db:migrate
npm run dev
```

開啟：
- `/admin/patrol`：巡檢點與路線管理
- `/liff`：員工端骨架
- `/customer`：客戶唯讀入口骨架
- `/api/health`：健康檢查

## 目前限制

此提交為工程骨架，不包含正式 LINE Channel、登入授權、照片物件儲存或完整離線同步。這些工作已列於 `docs/implementation-plan.md`。

## 文件
- `AGENTS.md`：Codex 開發規則
- `docs/spec-v1.md`：產品規格基線
- `docs/architecture.md`：架構及資料流
- `docs/implementation-plan.md`：里程碑與 backlog
