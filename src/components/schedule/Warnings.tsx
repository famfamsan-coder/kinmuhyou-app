"use client";

import SectionCard from "@/components/ui/SectionCard";
import { useAggregation } from "@/hooks/useAggregation";
import { useWarnings } from "@/hooks/useWarnings";
import type { WarningItem, WarningLevel } from "@/types";

/** レベル別スタイル（Tailwind JIT スキャン用にリテラルで定義） */
const ROW_STYLE: Record<WarningLevel, string> = {
  error: "border-red-200 bg-red-50 text-red-800",
  warn:  "border-yellow-200 bg-yellow-50 text-yellow-800",
  info:  "border-blue-200 bg-blue-50 text-blue-700",
};

const ICON: Record<WarningLevel, string> = {
  error: "●",
  warn:  "▲",
  info:  "ℹ",
};

const ICON_COLOR: Record<WarningLevel, string> = {
  error: "text-red-500",
  warn:  "text-yellow-500",
  info:  "text-blue-400",
};

function WarningRow({ item }: { item: WarningItem }) {
  return (
    <div
      className={`flex items-start gap-2 text-xs px-2.5 py-1.5 border rounded
                  ${ROW_STYLE[item.level]}`}
    >
      <span className={`mt-px shrink-0 font-bold text-[10px] ${ICON_COLOR[item.level]}`}>
        {ICON[item.level]}
      </span>
      <span className="leading-relaxed">{item.message}</span>
    </div>
  );
}

/**
 * 警告一覧コンポーネント
 *
 * - エラー・注意件数をタイトルバーのバッジで表示（一目で把握できる）
 * - 内容は error → warn → info の順に並ぶ（detectAllWarnings でソート済み）
 */
export default function Warnings() {
  const { dailyAggregates, employeeAggregates } = useAggregation();
  const { warnings, errorCount, warnCount } = useWarnings(
    dailyAggregates,
    employeeAggregates
  );

  // タイトルバーに表示するバッジ
  const titleBadge = (
    <div className="flex items-center gap-1.5">
      {errorCount > 0 && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full
                         bg-red-100 text-red-700 text-xs font-semibold leading-none">
          <span className="text-red-500 text-[10px]">●</span>
          エラー {errorCount}
        </span>
      )}
      {warnCount > 0 && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full
                         bg-yellow-100 text-yellow-700 text-xs font-semibold leading-none">
          <span className="text-yellow-500 text-[10px]">▲</span>
          注意 {warnCount}
        </span>
      )}
      {errorCount === 0 && warnCount === 0 && warnings.some(w => w.level !== "info") === false && warnings.length > 0 && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full
                         bg-green-100 text-green-700 text-xs font-semibold leading-none">
          ✓ 問題なし
        </span>
      )}
    </div>
  );

  return (
    <SectionCard title="警告・チェック結果" titleRight={titleBadge}>
      <div className="flex flex-col gap-1">
        {warnings.map((w, i) => (
          <WarningRow
            key={`${w.code}-${w.employeeId ?? ""}-${w.day ?? i}`}
            item={w}
          />
        ))}
      </div>
    </SectionCard>
  );
}
