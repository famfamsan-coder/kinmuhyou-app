"use client";

import SectionCard from "@/components/ui/SectionCard";
import { useYearMonth } from "@/context/YearMonthContext";
import { getPrevMonth, getNextMonth, formatYearMonth } from "@/lib/dateUtils";

/**
 * 月選択エリア
 * - ◀ / ▶ ボタンで前後月に移動
 * - <input type="month"> で直接年月を指定可能
 * - 選択した年月は YearMonthContext 経由で全コンポーネントに伝播
 */
export default function MonthSelector() {
  const { yearMonth, setYearMonth } = useYearMonth();

  // <input type="month"> の value 形式: "YYYY-MM"
  const inputValue = `${yearMonth.year}-${String(yearMonth.month).padStart(2, "0")}`;

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const [y, m] = e.target.value.split("-").map(Number);
    if (y && m) setYearMonth({ year: y, month: m });
  }

  return (
    <SectionCard title="対象月">
      <div className="flex flex-col gap-2">
        {/* 前後ナビゲーション */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setYearMonth(getPrevMonth(yearMonth))}
            className="w-8 h-8 flex items-center justify-center rounded
                       hover:bg-blue-50 active:bg-blue-100
                       text-gray-500 hover:text-blue-700 text-sm transition-colors"
            aria-label="前月へ"
          >
            ◀
          </button>
          <span className="flex-1 text-center text-sm font-bold text-gray-800 tabular-nums">
            {formatYearMonth(yearMonth)}
          </span>
          <button
            onClick={() => setYearMonth(getNextMonth(yearMonth))}
            className="w-8 h-8 flex items-center justify-center rounded
                       hover:bg-blue-50 active:bg-blue-100
                       text-gray-500 hover:text-blue-700 text-sm transition-colors"
            aria-label="翌月へ"
          >
            ▶
          </button>
        </div>

        {/* 直接入力 */}
        <input
          type="month"
          value={inputValue}
          onChange={handleInputChange}
          className="w-full text-xs border border-gray-300 rounded px-2 py-1.5
                     text-gray-700 bg-white
                     focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400"
          title="年月を直接入力"
        />
      </div>
    </SectionCard>
  );
}
