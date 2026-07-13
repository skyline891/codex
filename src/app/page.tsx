import Link from "next/link";
import { AppShell } from "@/components/app-shell";

export default function Home() {
  return (
    <AppShell>
      <section className="hero">
        <div className="panel">
          <div className="eyebrow">Initial engineering handoff</div>
          <h1>LINE 巡檢與打卡系統</h1>
          <p className="muted">
            第一個可開發切片已聚焦於管理人員建立巡檢點、組合巡檢路線，以及發布不可變的路線版本。
          </p>
          <div className="actions">
            <Link className="button" href="/admin/patrol">開始設定巡檢</Link>
            <Link className="button secondary" href="/liff">檢視員工端骨架</Link>
          </div>
        </div>
        <div className="panel">
          <span className="badge success">V1.0 規格已鎖定</span>
          <div className="status-line"><span>案場容量</span><strong>100</strong></div>
          <div className="status-line"><span>保全員容量</span><strong>200</strong></div>
          <div className="status-line"><span>離線模式</span><strong>已載入後離線</strong></div>
          <div className="status-line"><span>軌跡</span><strong>掃描點軌跡</strong></div>
        </div>
      </section>

      <section className="grid">
        <article className="card stat"><strong>01</strong><h2>管理端</h2><p className="muted">巡檢點、路線、版本及 QR 資產管理。</p></article>
        <article className="card stat"><strong>02</strong><h2>LINE 員工端</h2><p className="muted">班表、打卡、掃描、重要點照片及離線佇列。</p></article>
        <article className="card stat"><strong>03</strong><h2>客戶入口</h2><p className="muted">依客戶及案場範圍提供唯讀即時狀態與報表。</p></article>
      </section>

      <section className="panel section">
        <h2>工程原則</h2>
        <div className="grid two">
          <div><h3>事件不可覆寫</h3><p className="muted">打卡、巡檢、異常及稽核均保留原始事件，調整以新紀錄表示。</p></div>
          <div><h3>發布版本不可變</h3><p className="muted">路線發布後禁止修改；異動必須建立新版本。</p></div>
          <div><h3>後端範圍驗證</h3><p className="muted">客戶、區域及案場權限不依賴前端隱藏。</p></div>
          <div><h3>離線冪等同步</h3><p className="muted">每筆事件使用 UUID，取得逐筆 ACK 後才能清除本機資料。</p></div>
        </div>
      </section>
    </AppShell>
  );
}
