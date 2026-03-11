"use client";

import { useMemo } from "react";
import { useYearMonth } from "@/context/YearMonthContext";
import { useSchedule } from "@/context/ScheduleContext";
import { useRestSettings } from "@/context/RestSettingsContext";
import { INITIAL_EMPLOYEES } from "@/data/employees";
import {
  detectAllWarnings,
  buildDayStatusMap,
  DEFAULT_WARNING_CONFIG,
  type DayStatus,
} from "@/lib/warningRules";
import type { DayAggregate, EmployeeAggregate } from "@/lib/aggregation";
import type { WarningItem } from "@/types";

export type { DayStatus };

type UseWarningsResult = {
  warnings: WarningItem[];
  /** 日 → DayStatus マップ（DailyTotals のインジケーター行で使用） */
  dayStatusMap: Record<number, DayStatus>;
  errorCount: number;
  warnCount: number;
};

/**
 * useWarnings
 *
 * 集計済みデータを受け取り、警告リストと日別ステータスを返すフック
 *
 * 引数で集計データを受け取る設計にしているのは:
 *   - useAggregation() の useMemo 計算を呼び元と共有できる
 *   - 引数が変わった時点で自動的に警告も再計算される
 *   - 純関数 detectAllWarnings のラッパーとして薄く保てる
 *
 * RestSettingsContext から getRestTarget を取得し、
 * 公休不足/超過の警告チェックに使用する。
 */
export function useWarnings(
  dailyAggregates: DayAggregate[],
  empAggregates: EmployeeAggregate[]
): UseWarningsResult {
  const { yearMonth } = useYearMonth();
  const { year, month } = yearMonth;
  const { getShift } = useSchedule();
  const { getRestTarget } = useRestSettings();

  const warnings = useMemo(
    () =>
      detectAllWarnings(
        year,
        month,
        dailyAggregates,
        empAggregates,
        INITIAL_EMPLOYEES,
        (empId, day) => getShift(empId, year, month, day),
        DEFAULT_WARNING_CONFIG,
        (empId) => getRestTarget(empId, year, month)
      ),
    [year, month, dailyAggregates, empAggregates, getShift, getRestTarget]
  );

  const dayStatusMap = useMemo(
    () => buildDayStatusMap(dailyAggregates, warnings),
    [dailyAggregates, warnings]
  );

  const errorCount = warnings.filter((w) => w.level === "error").length;
  const warnCount = warnings.filter((w) => w.level === "warn").length;

  return { warnings, dayStatusMap, errorCount, warnCount };
}
