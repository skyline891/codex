import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "保全 LINE 巡檢平台",
  description: "LINE 巡檢、打卡、管理端與客戶入口",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-Hant">
      <body>{children}</body>
    </html>
  );
}
