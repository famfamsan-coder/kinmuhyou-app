"use client";

import { useMemo } from "react";
import { useYearMonth } from "@/context/YearMonthContext";
import { useSchedule } from "@/context/ScheduleContext";
import { INITIAL_EMPLOYEES } from "@/data/employees";
import {
  calcAllDayAggregates,
  calcAllEmployeeAggregates,
  getWeekCount,
  type DayAggregate,
  type EmployeeAggregate,
} from "@/lib/aggregation";

export type { DayAggregate, EmployeeAggregate };

/**
 * useAggregation
 *
 * ScheduleContext（勤務割当）と YearMonthContext（選択月）を読み取り、
 * 日別集計・職員別集計をリアルタイムで計算して返すフック
 *
 * useMemo の依存: getShift の参照は assignments 更新時に変わるため、
 * セル編集のたびに集計が自動再計算される
 *
 * 返り値は DailyTotals / StaffTotals / Warnings から共通して使える
 */
export function useAggregation() {
  const { yearMonth } = useYearMonth();
  const { year, month } = yearMonth;
  const { getShift } = useSchedule();

  const weekCount = getWeekCount(year, month);

  const dailyAggregates: DayAggregate[] = useMemo(
    () =>
      calcAllDayAggregates(year, month, INITIAL_EMPLOYEES, (empId, day) =>
        getShift(empId, year, month, day)
      ),
    // getShift は assignments 更新時に参照が変わる → セル編集で再計算される
    [year, month, getShift]
  );

  const employeeAggregates: EmployeeAggregate[] = useMemo(
    () =>
      calcAllEmployeeAggregates(year, month, INITIAL_EMPLOYEES, (empId, day) =>
        getShift(empId, year, month, day)
      ),
    [year, month, getShift]
  );

  return { dailyAggregates, employeeAggregates, weekCount };
}
