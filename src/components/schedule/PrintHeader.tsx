"use client";

import { useYearMonth } from "@/context/YearMonthContext";
import { formatYearMonth } from "@/lib/dateUtils";

/**
 * 印刷専用ヘッダー
 *
 * 画面: hidden（非表示）
 * 印刷: block（表示）
 *
 * AppHeader は印刷時に非表示になるため、このコンポーネントで
 * 「厨房勤務表」タイトルと対象年月を印刷ページに出力する。
 */
export default function PrintHeader() {
  const { yearMonth } = useYearMonth();

  return (
    <div className="hidden print:block">
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          borderBottom: "2px solid #1e3a5f",
          paddingBottom: "4pt",
          marginBottom: "6pt",
        }}
      >
        <h1
          style={{
            fontSize: "13pt",
            fontWeight: "bold",
            margin: 0,
            letterSpacing: "0.05em",
          }}
        >
          厨房勤務表
        </h1>
        <span style={{ fontSize: "10pt", fontWeight: "600" }}>
          {formatYearMonth(yearMonth)}
        </span>
      </div>
    </div>
  );
}
