import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "厨房勤務表 | 特別養護老人ホーム",
  description: "特別養護老人ホーム厨房向け勤務表自動化アプリ",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
