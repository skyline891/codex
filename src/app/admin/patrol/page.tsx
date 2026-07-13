import { AppShell } from "@/components/app-shell";
import { PatrolAdmin } from "./patrol-admin";

export default function AdminPatrolPage() {
  return (
    <AppShell>
      <div className="eyebrow">Management Web</div>
      <h1>巡檢點與路線管理</h1>
      <p className="muted">授權管理人員可建立點位、組合路線、調整順序並發布不可變版本。</p>
      <PatrolAdmin />
    </AppShell>
  );
}
