"use client";

import { useState } from "react";
import SectionCard from "@/components/ui/SectionCard";
import { useYearMonth } from "@/context/YearMonthContext";
import { useRestSettings, DEFAULT_REST_TARGET } from "@/context/RestSettingsContext";
import { INITIAL_EMPLOYEES } from "@/data/employees";

/**
 * 公休数設定エリア
 *
 * 職員ごとにその月の目標公休日数を設定する。
 * 職員別集計（StaffTotals）で目標と実績を比較するために使う。
 *
 * - 「全員に適用」ボタンで一括設定可能
 * - 個別入力でも変更可能
 * - 月ごとに保存（localStorage 経由）
 */
export default function RestSettings() {
  const { yearMonth } = useYearMonth();
  const { year, month } = yearMonth;
  const { getRestTarget, setRestTarget } = useRestSettings();

  // 一括設定用の入力値
  const [bulkValue, setBulkValue] = useState<string>(String(DEFAULT_REST_TARGET));

  function handleBulkSet() {
    const v = parseInt(bulkValue, 10);
    if (isNaN(v) || v < 0) return;
    for (const emp of INITIAL_EMPLOYEES) {
      setRestTarget(emp.id, year, month, v);
    }
  }

  return (
    <SectionCard
      title="公休数設定"
      className="border-l-[3px] border-l-gray-400"
      titleRight={
        <span className="text-xs text-gray-400 font-normal">
          月ごとに職員別で設定
        </span>
      }
    >
      {/* 一括設定 */}
      <div className="flex items-center gap-2 mb-3 pb-2 border-b border-gray-100">
        <span className="text-xs text-gray-600">一括設定:</span>
        <input
          type="number"
          min={0}
          max={31}
          value={bulkValue}
          onChange={(e) => setBulkValue(e.target.value)}
          className="w-14 text-xs border border-gray-300 rounded px-2 py-1 text-center
                     focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
        <span className="text-xs text-gray-400">日</span>
        <button
          onClick={handleBulkSet}
          className="text-xs px-3 py-1 bg-gray-100 border border-gray-300 rounded
                     hover:bg-gray-200 text-gray-700 transition-colors"
        >
          全員に適用
        </button>
      </div>

      {/* 職員別個別入力 */}
      <div className="grid grid-cols-3 gap-x-6 gap-y-2">
        {INITIAL_EMPLOYEES.map((emp) => {
          const target = getRestTarget(emp.id, year, month);
          return (
            <div key={emp.id} className="flex items-center gap-1.5">
              <span className="text-xs text-gray-700 w-10 truncate">{emp.name}</span>
              <input
                type="number"
                min={0}
                max={31}
                value={target}
                onChange={(e) => {
                  const v = parseInt(e.target.value, 10);
                  if (!isNaN(v) && v >= 0) setRestTarget(emp.id, year, month, v);
                }}
                className="w-14 text-xs border border-gray-300 rounded px-2 py-1 text-center
                           focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
              <span className="text-xs text-gray-400">日</span>
            </div>
          );
        })}
      </div>
    </SectionCard>
  );
}
