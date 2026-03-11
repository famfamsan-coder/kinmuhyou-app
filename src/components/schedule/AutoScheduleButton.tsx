"use client";

import { useState, useCallback } from "react";
import { useSchedule } from "@/context/ScheduleContext";
import { useRequest } from "@/context/RequestContext";
import { useYearMonth } from "@/context/YearMonthContext";
import { useRestSettings } from "@/context/RestSettingsContext";
import { INITIAL_EMPLOYEES } from "@/data/employees";
import { generateSchedule } from "@/lib/autoSchedule";

/**
 * 自動作成ボタン
 *
 * 押下時に generateSchedule を呼び出し、結果を bulkSetShift で一括反映する。
 * 確認ダイアログで誤操作を防ぐ。
 * 生成後の手動修正は従来どおりセルをクリックして行う。
 *
 * RestSettingsContext から各職員の目標公休日数を取得して generateSchedule に渡す。
 * これにより自動作成時に設定公休数が反映される。
 */
export default function AutoScheduleButton() {
  const { bulkSetShift } = useSchedule();
  const { getRequest } = useRequest();
  const { yearMonth } = useYearMonth();
  const { year, month } = yearMonth;
  const { getRestTarget } = useRestSettings();

  const [isRunning, setIsRunning] = useState(false);

  const handleGenerate = useCallback(() => {
    const confirmed = window.confirm(
      `${year}年${month}月の勤務表を自動作成します。\n` +
        "現在の割り当ては上書きされます。よろしいですか？"
    );
    if (!confirmed) return;

    setIsRunning(true);
    try {
      const result = generateSchedule(
        year,
        month,
        INITIAL_EMPLOYEES,
        (empId, y, m, d) => getRequest(empId, y, m, d),
        // 各職員の目標公休日数を渡す（設定公休数を自動作成に反映）
        (empId) => getRestTarget(empId, year, month)
      );
      bulkSetShift(result);
    } catch (err) {
      // 予期しないエラーは alert で通知し、画面を壊さない
      console.error("[AutoSchedule] 生成中にエラーが発生しました", err);
      alert("自動作成中にエラーが発生しました。コンソールを確認してください。");
    } finally {
      setIsRunning(false);
    }
  }, [year, month, getRequest, bulkSetShift, getRestTarget]);

  return (
    <button
      onClick={handleGenerate}
      disabled={isRunning}
      className="text-xs px-3 py-1 bg-blue-600 hover:bg-blue-700 active:bg-blue-800
                 text-white border border-blue-700 rounded font-semibold
                 disabled:opacity-40 disabled:cursor-not-allowed
                 transition-colors"
    >
      {isRunning ? "作成中…" : "⚡ 自動作成"}
    </button>
  );
}
