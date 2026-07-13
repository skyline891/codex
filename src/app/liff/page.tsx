import { AppShell } from "@/components/app-shell";

export default function LiffPage() {
  return (
    <AppShell>
      <div className="eyebrow">LINE MINI App / LIFF</div>
      <h1>保全員巡檢端骨架</h1>
      <div className="phone section">
        <span className="badge success">當班巡檢包已載入</span>
        <h2 style={{ marginTop: 16 }}>信義商辦・夜班</h2>
        <p className="muted">勤務時間 19:00–07:00｜夜班第一輪 V1</p>
        <div className="status-line"><span>巡檢進度</span><strong>2 / 8</strong></div>
        <div className="status-line"><span>待同步</span><strong>0</strong></div>
        <div className="status-line"><span>網路狀態</span><strong>在線</strong></div>
        <div className="actions">
          <button className="button" type="button">掃描 QR Code</button>
          <button className="button secondary" type="button">上下班打卡</button>
        </div>
        <div className="notice section">此頁為 UI 骨架。LINE Token 驗證、IndexedDB 事件佇列及 scanCodeV2 將在下一個里程碑接入。</div>
      </div>
    </AppShell>
  );
}
