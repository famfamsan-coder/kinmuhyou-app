"use client";

import { useState, useCallback } from "react";
import { useYearMonth } from "@/context/YearMonthContext";
import { useSchedule } from "@/context/ScheduleContext";
import { useRequest } from "@/context/RequestContext";
import { useRestSettings } from "@/context/RestSettingsContext";
import { saveMonthSchedule, saveMonthRequests, saveRestSettings } from "@/lib/repository";

type SaveStatus = "idle" | "saving" | "saved" | "error";

/** 状態ごとのラベル（Tailwind JIT のためリテラルで定義） */
const LABEL: Record<SaveStatus, string> = {
  idle: "💾 保存",
  saving: "保存中…",
  saved: "✓ 保存済",
  error: "! 保存失敗",
};

const COLOR_CLASS: Record<SaveStatus, string> = {
  idle: "bg-white border-gray-300 text-gray-700 hover:bg-gray-50",
  saving: "bg-white border-gray-300 text-gray-400 cursor-not-allowed",
  saved: "bg-green-50 border-green-400 text-green-700",
  error: "bg-red-50 border-red-400 text-red-700",
};

/**
 * 月次データ手動保存ボタン
 *
 * 押下時に現在の年月のデータ（勤務割当・希望情報）を localStorage に保存する。
 * 自動保存ではなく手動保存にしている理由:
 *   - 途中の編集を誤って保存しないようにするため
 *   - 「保存した」という確認を操作者に与えるため
 *   - 業務ツールとして意図的な操作タイミングを明確にするため
 *
 * 保存後は 2秒間「✓ 保存済」を表示してから idle に戻る。
 */
export default function SaveButton() {
  const { yearMonth } = useYearMonth();
  const { year, month } = yearMonth;
  const { getMonthAssignments } = useSchedule();
  const { getMonthRawRequests } = useRequest();
  const { getMonthRestSettings } = useRestSettings();

  const [status, setStatus] = useState<SaveStatus>("idle");

  const handleSave = useCallback(async () => {
    if (status === "saving") return;
    setStatus("saving");

    try {
      const assignments = getMonthAssignments(year, month);
      const requests = getMonthRawRequests(year, month);
      const restSettingsData = getMonthRestSettings(year, month);

      // 勤務割当・希望情報・公休設定を並行保存
      await Promise.all([
        saveMonthSchedule(year, month, assignments),
        saveMonthRequests(year, month, requests),
        saveRestSettings(year, month, restSettingsData),
      ]);

      setStatus("saved");
      // 2秒後に idle に戻す
      setTimeout(() => setStatus("idle"), 2000);
    } catch (err) {
      console.error("[SaveButton] 保存に失敗しました", err);
      setStatus("error");
      // 3秒後に idle に戻す
      setTimeout(() => setStatus("idle"), 3000);
    }
  }, [status, year, month, getMonthAssignments, getMonthRawRequests, getMonthRestSettings]);

  return (
    <button
      onClick={handleSave}
      disabled={status === "saving"}
      className={`text-xs px-3 py-1 border rounded transition-colors
                  disabled:cursor-not-allowed ${COLOR_CLASS[status]}`}
    >
      {LABEL[status]}
    </button>
  );
}
