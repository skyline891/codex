import Link from "next/link";
import type { ReactNode } from "react";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="shell">
      <header className="topbar">
        <Link className="brand" href="/">保全巡檢平台</Link>
        <nav className="nav" aria-label="主要功能">
          <Link href="/admin/patrol">管理後台</Link>
          <Link href="/liff">LINE 員工端</Link>
          <Link href="/customer">客戶入口</Link>
          <Link href="/api/health">API Health</Link>
        </nav>
      </header>
      <main className="container">{children}</main>
    </div>
  );
}
