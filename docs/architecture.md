# 系統架構

## 模組化單體
第一階段採單一 Next.js 應用與 PostgreSQL：

```text
LINE MINI App / LIFF ─┐
管理端 Web ───────────┼─ Next.js UI + API Routes ─ PostgreSQL
客戶唯讀入口 ────────┘                  └───── Object Storage（後續）
```

規模不需要先拆微服務。領域邊界保留為：身分、主檔、排班、出勤、巡檢、同步、事件、客戶入口、報表、通知、稽核與保存。

## 第一垂直切片

```text
管理者建立巡檢點
→ 加入路線草稿
→ 調整順序與規則
→ 發布 Route Version
→ 資料庫 trigger 鎖定發布版本
→ 後續勤務引用固定版本
```

## 資料一致性
- `route_templates` 表示可持續演進的路線概念。
- `route_versions` 表示不可變發布版本。
- `route_version_points` 保存該版本的點位快照規則。
- PostgreSQL trigger 防止任何已發布版本及其點位被更新或刪除。
- `audit_logs` 保存管理操作前後值、原因、操作者與 IP。

## 後續事件模型
打卡、巡檢及異常將採 append-only：

```text
client event UUID
→ 離線佇列
→ sync batch
→ 後端驗證與冪等寫入
→ ACCEPTED / WARNING / REJECTED_REVIEW
→ 逐筆 ACK
```

## 安全邊界
- LINE token 僅後端驗證。
- 管理端與客戶端採 MFA。
- 所有 API 依角色、客戶、區域及案場 scope 驗證。
- QR 私鑰只存在 Secret Manager；前端只取得公鑰。
- 照片使用短效簽章 URL，所有下載留稽核。
- 正式環境必須拆分開發、測試及正式帳戶與資料庫。
