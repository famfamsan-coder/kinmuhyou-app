/**
 * 勤務表 集計ロジック
 *
 * 設計方針:
 * - 純関数のみ（React / Context への依存なし）
 * - getShift / Employee[] を引数で受け取る設計 → テスト容易・再利用しやすい
 * - 自動作成ロジックからも同じ関数を呼べる
 *
 * 管理栄養士の扱い:
 *   isDietitian=true の職員は「現場稼働」から除外する
 *   - 早番/日勤/遅番 の人数カウントに含めない
 *   - 合計稼働力の計算にも含めない
 *   - 職員別集計はどの職員にも表示（管理栄養士自身の確認用）
 *
 * パートの扱い:
 *   - 人数カウント: 1 としてカウント（頭数）
 *   - 稼働力: 0.5 として加算（戦力換算）
 */

import type { Employee, ShiftSymbol } from "@/types";
import { SHIFT_TYPE_MAP } from "@/data/shiftTypes";
import { getDaysInMonth, getDayOfWeek } from "@/lib/dateUtils";

// ─────────────────────────────────────────────
// 出力型
// ─────────────────────────────────────────────

/** 1日分の集計 */
export type DayAggregate = {
  day: number;
  /** 現場シフト別人数（管理栄養士除外、パートも1でカウント） */
  shiftHeadcount: Partial<Record<ShiftSymbol, number>>;
  /** 合計出勤人数（管理栄養士除外） */
  totalHeadcount: number;
  /**
   * 合計稼働力（管理栄養士=0 / 正職員=1 / パート=0.5）
   * 次の警告チェックで「必要稼働力を満たしているか」の判定に使う
   */
  totalCapacity: number;
};

/** 1職員・1ヶ月分の集計 */
export type EmployeeAggregate = {
  employeeId: string;
  /** シフト別カウント（全シフト） */
  shiftCounts: Partial<Record<ShiftSymbol, number>>;
  /** 出勤日数合計（isWorkDay=true のシフト） */
  workTotal: number;
  /** 公休・希望休などの休日合計（isRestDay=true のシフト） */
  restTotal: number;
  /**
   * 有給休暇日数（"有" シフトの日数）
   * isWorkDay=false / isRestDay=false のため workTotal・restTotal とは独立したカウント
   */
  paidLeaveTotal: number;
  /**
   * 週ごとの出勤日数
   * 週区切り: 1-7 / 8-14 / 15-21 / 22-28 / 29-(月末)
   * 警告チェックで「週の出勤が規定日数を超えていないか」を確認するために使う
   */
  weeklyWork: number[];
  /**
   * 月内の最大連続勤務日数
   * 警告チェック（連続6日以上）で使用
   */
  maxConsecutiveWork: number;
  /**
   * 前半（1〜15日）の出勤日数
   * 前半・後半の偏りチェックに使用
   */
  frontHalfWork: number;
  /**
   * 後半（16日以降）の出勤日数
   * 前半・後半の偏りチェックに使用
   */
  backHalfWork: number;
};

// ─────────────────────────────────────────────
// ヘルパー
// ─────────────────────────────────────────────

/** 職員の稼働力係数を返す（管理栄養士=0 / 正職員=1 / パート=0.5） */
export function getCapacityWeight(emp: Employee): number {
  if (emp.isDietitian) return 0;
  return emp.employeeType === "partTime" ? 0.5 : 1;
}

/**
 * 週インデックスを返す（0 始まり）
 * day 1-7 → 0, 8-14 → 1, 15-21 → 2, 22-28 → 3, 29+ → 4
 */
export function getWeekIndex(day: number): number {
  return Math.min(Math.floor((day - 1) / 7), 4);
}

/** 月の週数（4 or 5） */
export function getWeekCount(year: number, month: number): number {
  return Math.ceil(getDaysInMonth(year, month) / 7);
}

/**
 * 稼働力を読みやすい文字列に変換
 * 整数なら "3"、小数なら "3.5"
 */
export function formatCapacity(capacity: number): string {
  return capacity % 1 === 0 ? String(capacity) : capacity.toFixed(1);
}

// ─────────────────────────────────────────────
// 日別集計
// ─────────────────────────────────────────────

/**
 * 1日分の集計を計算する純関数
 *
 * @param employees  全職員リスト
 * @param getShift   (empId) => ShiftSymbol のルックアップ関数
 */
export function calcDayAggregate(
  day: number,
  employees: Employee[],
  getShift: (empId: string) => ShiftSymbol
): DayAggregate {
  const shiftHeadcount: Partial<Record<ShiftSymbol, number>> = {};
  let totalHeadcount = 0;
  let totalCapacity = 0;

  for (const emp of employees) {
    const shiftId = getShift(emp.id);
    if (!shiftId) continue;

    const shift = SHIFT_TYPE_MAP[shiftId];
    if (!shift?.isWorkDay) continue;

    // 管理栄養士は現場カウント・稼働力から除外
    if (!emp.isDietitian) {
      shiftHeadcount[shiftId] = (shiftHeadcount[shiftId] ?? 0) + 1;
      totalHeadcount++;
      totalCapacity += getCapacityWeight(emp);
    }
  }

  return { day, shiftHeadcount, totalHeadcount, totalCapacity };
}

/**
 * 全日分の集計配列を返す
 * ScheduleContext の getShift を渡すことでセル編集時に即時更新できる
 */
export function calcAllDayAggregates(
  year: number,
  month: number,
  employees: Employee[],
  getShift: (empId: string, day: number) => ShiftSymbol
): DayAggregate[] {
  const daysInMonth = getDaysInMonth(year, month);
  return Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    return calcDayAggregate(day, employees, (empId) =>
      getShift(empId, day)
    );
  });
}

// ─────────────────────────────────────────────
// 職員別集計
// ─────────────────────────────────────────────

/**
 * 1職員の月次集計を計算する純関数
 *
 * @param getShift  (day) => ShiftSymbol のルックアップ関数
 */
export function calcEmployeeAggregate(
  emp: Employee,
  year: number,
  month: number,
  getShift: (day: number) => ShiftSymbol
): EmployeeAggregate {
  const daysInMonth = getDaysInMonth(year, month);
  const weekCount = getWeekCount(year, month);
  const weeklyWork: number[] = Array(weekCount).fill(0);

  const shiftCounts: Partial<Record<ShiftSymbol, number>> = {};
  let workTotal = 0;
  let restTotal = 0;
  let paidLeaveTotal = 0;
  let maxConsecutiveWork = 0;
  let currentStreak = 0;
  let frontHalfWork = 0;
  let backHalfWork = 0;

  for (let day = 1; day <= daysInMonth; day++) {
    const shiftId = getShift(day);
    if (!shiftId) {
      currentStreak = 0;
      continue;
    }

    const shift = SHIFT_TYPE_MAP[shiftId];
    if (!shift) {
      currentStreak = 0;
      continue;
    }

    shiftCounts[shiftId] = (shiftCounts[shiftId] ?? 0) + 1;

    if (shift.isWorkDay) {
      workTotal++;
      weeklyWork[getWeekIndex(day)]++;
      currentStreak++;
      if (currentStreak > maxConsecutiveWork) maxConsecutiveWork = currentStreak;
      if (day <= 15) frontHalfWork++;
      else backHalfWork++;
    } else {
      currentStreak = 0;
    }
    if (shift.isRestDay) {
      restTotal++;
    }
    // 有給休暇は isWorkDay=false / isRestDay=false なので独立してカウント
    if (shiftId === "有") {
      paidLeaveTotal++;
    }
  }

  return {
    employeeId: emp.id, shiftCounts, workTotal, restTotal,
    paidLeaveTotal, weeklyWork, maxConsecutiveWork,
    frontHalfWork, backHalfWork,
  };
}

/**
 * 全職員の月次集計配列を返す
 */
export function calcAllEmployeeAggregates(
  year: number,
  month: number,
  employees: Employee[],
  getShift: (empId: string, day: number) => ShiftSymbol
): EmployeeAggregate[] {
  return employees.map((emp) =>
    calcEmployeeAggregate(emp, year, month, (day) =>
      getShift(emp.id, day)
    )
  );
}

// ─────────────────────────────────────────────
// 警告判定用アクセサ（次ステップで使用）
// ─────────────────────────────────────────────

/**
 * 日次集計から「稼働力不足の日」を抽出する
 * 次の警告チェックで使用
 *
 * @param required  最低必要稼働力（例: 2.5 = 正2名+パート1名）
 */
export function findLowCapacityDays(
  dayAggregates: DayAggregate[],
  required: number
): number[] {
  return dayAggregates
    .filter((d) => d.totalCapacity < required)
    .map((d) => d.day);
}

/**
 * 職員別集計から「公休が少ない職員」を抽出する
 * 次の警告チェックで使用
 *
 * @param minRestDays  最低公休日数（例: 8）
 */
export function findLowRestEmployees(
  empAggregates: EmployeeAggregate[],
  minRestDays: number
): string[] {
  return empAggregates
    .filter((e) => e.restTotal < minRestDays)
    .map((e) => e.employeeId);
}

/**
 * 連続勤務日数を日ごとに計算する
 * 次の警告チェックで使用
 */
export function calcConsecutiveWorkDays(
  year: number,
  month: number,
  empId: string,
  getShift: (day: number) => ShiftSymbol
): number[] {
  const daysInMonth = getDaysInMonth(year, month);
  const result: number[] = Array(daysInMonth + 1).fill(0);

  for (let day = 1; day <= daysInMonth; day++) {
    const shiftId = getShift(day);
    const shift = SHIFT_TYPE_MAP[shiftId];
    if (shift?.isWorkDay) {
      result[day] = result[day - 1] + 1;
    } else {
      result[day] = 0;
    }
  }

  // day 1 始まりに揃える
  return result.slice(1);
}

/**
 * 曜日別出勤カウントを返す（0=日, 1=月, ..., 6=土）
 * 次の警告チェックで使用
 */
export function calcWeekdayWorkCounts(
  year: number,
  month: number,
  getShift: (day: number) => ShiftSymbol
): number[] {
  const daysInMonth = getDaysInMonth(year, month);
  const counts = Array(7).fill(0);

  for (let day = 1; day <= daysInMonth; day++) {
    const shiftId = getShift(day);
    const shift = SHIFT_TYPE_MAP[shiftId];
    if (shift?.isWorkDay) {
      counts[getDayOfWeek(year, month, day)]++;
    }
  }

  return counts;
}
