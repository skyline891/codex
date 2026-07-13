import { AppShell } from "@/components/app-shell";

export default function CustomerPage() {
  return (
    <AppShell>
      <div className="eyebrow">Customer read-only portal</div>
      <h1>客戶巡檢總覽</h1>
      <p className="muted">僅顯示被授權案場，並預設遮罩員工個資。</p>
      <section className="grid section">
        <article className="card stat"><strong>96%</strong><span className="muted">本月巡檢完成率</span></article>
        <article className="card stat"><strong>1</strong><span className="muted">處理中異常</span></article>
        <article className="card stat"><strong>3 分鐘前</strong><span className="muted">最後收到巡檢資料</span></article>
      </section>
      <section className="panel section">
        <div className="toolbar"><h2>授權案場</h2><span className="badge">唯讀</span></div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>案場</th><th>當班人員</th><th>巡檢</th><th>資料新鮮度</th><th>狀態</th></tr></thead>
            <tbody><tr><td>信義商辦</td><td>陳姓保全 A12***</td><td>2 / 8</td><td>3 分鐘</td><td><span className="badge success">巡檢中</span></td></tr></tbody>
          </table>
        </div>
        <p className="muted">掃描點之間的線段只代表事件時間排序，不代表實際連續 GPS 路徑。</p>
      </section>
    </AppShell>
  );
}
