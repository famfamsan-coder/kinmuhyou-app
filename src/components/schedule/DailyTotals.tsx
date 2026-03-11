"use client";

import SectionCard from "@/components/ui/SectionCard";
import { useYearMonth } from "@/context/YearMonthContext";
import { getDaysArray, getDayOfWeek, WEEKDAY_LABELS } from "@/lib/dateUtils";
import { getDayHeaderClass, getDayCellBgClass, getDowTextClass } from "@/lib/tableStyles";
import { formatCapacity } from "@/lib/aggregation";
import { useAggregation } from "@/hooks/useAggregation";
import { useWarnings } from "@/hooks/useWarnings";
import type { DayAggregate } from "@/lib/aggregation";
import type { ShiftSymbol } from "@/types";
import type { DayStatus } from "@/hooks/useWarnings";

/** 表示する行の定義 */
type SummaryRow = {
  key: string;
  label: string;
  /** セルの値を DayAggregate から取り出す関数 */
  getValue: (agg: DayAggregate) => number;
  /** 値のフォーマット（デフォルト: 整数） */
  format?: (v: number) => string;
  /** 値が 0 のときのフォールバック表示 */
  emptyLabel?: string;
  /** 値が > 0 のときのテキストカラー */
  textColor?: string;
  /** 合計行などのハイライト */
  highlight?: boolean;
};

const SUMMARY_ROWS: SummaryRow[] = [
  {
    key: "早",
    label: "早番",
    getValue: (a) => a.shiftHeadcount["早"] ?? 0,
    textColor: "text-orange-600 font-semibold",
  },
  {
    key: "日",
    label: "日勤",
    getValue: (a) => a.shiftHeadcount["日"] ?? 0,
    textColor: "text-blue-700 font-semibold",
  },
  {
    key: "遅",
    label: "遅番",
    getValue: (a) => (a.shiftHeadcount["遅" as ShiftSymbol] ?? 0),
    textColor: "text-purple-600 font-semibold",
  },
  {
    key: "午パ",
    label: "午前P",
    getValue: (a) => (a.shiftHeadcount["午パ" as ShiftSymbol] ?? 0),
    textColor: "text-amber-600 font-semibold",
  },
  {
    key: "遅パ",
    label: "遅パ",
    getValue: (a) => (a.shiftHeadcount["遅パ" as ShiftSymbol] ?? 0),
    textColor: "text-yellow-600 font-semibold",
  },
  {
    key: "total",
    label: "勤務人数",
    getValue: (a) => a.totalHeadcount,
    textColor: "text-gray-800 font-bold",
    highlight: true,
  },
  {
    key: "capacity",
    label: "労働力",
    getValue: (a) => a.totalCapacity,
    format: (v) => formatCapacity(v),
    textColor: "text-gray-500",
    emptyLabel: "0",
  },
];

/**
 * 日別集計エリア
 *
 * セルを編集するたびに useAggregation が再計算され即時反映される
 * 管理栄養士は現場カウントから除外（稼働力 0）
 * パートは人数 1・稼働力 0.5 でカウント
 */
/** DayStatus → インジケーター用 Tailwind クラス（JIT スキャン用にリテラルで定義） */
const STATUS_DOT: Record<DayStatus, string> = {
  empty: "bg-gray-200",
  ok: "bg-green-400",
  warn: "bg-yellow-400",
  error: "bg-red-500",
};

const STATUS_TITLE: Record<DayStatus, string> = {
  empty: "未入力",
  ok: "問題なし",
  warn: "注意あり",
  error: "違反あり",
};

export default function DailyTotals() {
  const { yearMonth } = useYearMonth();
  const { year, month } = yearMonth;
  const days = getDaysArray(year, month);
  const { dailyAggregates, employeeAggregates } = useAggregation();
  const { dayStatusMap } = useWarnings(dailyAggregates, employeeAggregates);

  return (
    <SectionCard title="日別集計" className="border-l-[3px] border-l-teal-500">
      {/* 凡例 */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mb-2 text-xs text-gray-400">
        <span>勤務人数3人以上が基準（管理栄養士・公休・有給は除く）</span>
        <span className="flex items-center gap-1.5">
          状態：
          <span className="inline-flex items-center gap-1">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-green-400" />OK
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-yellow-400" />注意
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-red-500" />違反
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-gray-200" />未入力
          </span>
        </span>
      </div>

      <div className="overflow-x-auto">
        <table
          className="border-collapse text-xs"
          style={{ minWidth: `${96 + days.length * 32}px` }}
        >
          <thead>
            <tr className="sticky top-0 z-20">
              <th
                className="sticky left-0 z-30 bg-blue-800 border border-blue-700
                           px-2 py-1 text-left text-white whitespace-nowrap
                           w-20 min-w-[5rem]"
              >
                項目
              </th>
              {days.map((d) => {
                const dow = getDayOfWeek(year, month, d);
                return (
                  <th
                    key={d}
                    className={`border border-blue-700 px-0.5 py-1 text-center
                                text-white w-8 min-w-[2rem]
                                ${getDayHeaderClass(dow)}`}
                  >
                    <div className="font-bold leading-tight">{d}</div>
                    <div className={`leading-tight ${getDowTextClass(dow)}`}>
                      {WEEKDAY_LABELS[dow]}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {SUMMARY_ROWS.map((row, ri) => {
              const isEven = ri % 2 === 0;
              const rowBg = row.highlight
                ? isEven ? "bg-blue-50" : "bg-blue-100"
                : isEven ? "bg-white" : "bg-gray-50";

              return (
                <tr key={row.key} className={rowBg}>
                  {/* 行ラベル（sticky left） */}
                  <td
                    className={`sticky left-0 z-10 border-r border-gray-300
                                px-2 py-1.5 font-medium text-gray-700 whitespace-nowrap
                                ${rowBg}`}
                  >
                    {row.label}
                  </td>

                  {/* 各日のセル */}
                  {days.map((d) => {
                    const dow = getDayOfWeek(year, month, d);
                    const agg = dailyAggregates[d - 1];
                    const raw = agg ? row.getValue(agg) : 0;
                    const display = raw === 0
                      ? (row.emptyLabel ?? "—")
                      : (row.format ? row.format(raw) : String(raw));
                    const isEmpty = raw === 0 && !row.emptyLabel;

                    return (
                      <td
                        key={d}
                        className={`border border-gray-200 px-0.5 py-1.5 text-center
                                    ${getDayCellBgClass(dow, isEven)}`}
                      >
                        <span
                          className={
                            isEmpty
                              ? "text-gray-300"
                              : (row.textColor ?? "text-gray-700")
                          }
                        >
                          {display}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
            {/* ステータス行 */}
            <tr className="bg-gray-50">
              <td
                className="sticky left-0 z-10 border-r border-gray-300
                           px-2 py-1.5 font-medium text-gray-700 whitespace-nowrap bg-gray-50"
              >
                状態
              </td>
              {days.map((d) => {
                const dow = getDayOfWeek(year, month, d);
                const status: DayStatus = dayStatusMap[d] ?? "empty";
                return (
                  <td
                    key={d}
                    className={`border border-gray-200 px-0.5 py-1.5 text-center
                                ${getDayCellBgClass(dow, false)}`}
                  >
                    <span
                      className={`inline-block w-2.5 h-2.5 rounded-full ${STATUS_DOT[status]}`}
                      title={STATUS_TITLE[status]}
                    />
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </SectionCard>
  );
}
