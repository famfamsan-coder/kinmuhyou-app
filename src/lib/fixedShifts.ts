/**
 * 固定勤務ルール
 *
 * 特定の職員が毎週決まった曜日に出勤する場合のデフォルト割当ロジック。
 *
 * 優先順位:
 *   1. 保存済みの手動入力（空欄クリアも含む）
 *   2. 固定勤務デフォルト（手動入力がない日にのみ適用）
 *
 * マージ方法（呼び出し側）:
 *   bulkSetShift({ ...buildFixedShiftAssignments(year, month), ...savedData });
 *   → savedData が優先される（"" でも固定シフトを上書きできる）
 */

import type { ShiftSymbol } from "@/types";
import { getDaysInMonth, getDayOfWeek } from "@/lib/dateUtils";

type FixedShiftRule = {
  empId: string;
  /** 曜日インデックス 0=日, 1=月, ..., 6=土 */
  dayOfWeek: number;
  shiftId: ShiftSymbol;
};

/**
 * 固定勤務ルール一覧
 * 吉田（emp-09）: 月曜・土曜 → 午パ（09:00-13:00）
 */
export const FIXED_SHIFT_RULES: FixedShiftRule[] = [
  { empId: "emp-09", dayOfWeek: 1, shiftId: "午パ" }, // 吉田 月曜
  { empId: "emp-09", dayOfWeek: 6, shiftId: "午パ" }, // 吉田 土曜
];

/**
 * 指定月の固定勤務デフォルト割当を生成する（純関数）
 *
 * 返り値は「固定ルールが適用されるセル全部」の Record。
 * 手動入力との優先順位の制御は呼び出し側で行う。
 */
export function buildFixedShiftAssignments(
  year: number,
  month: number
): Record<string, ShiftSymbol> {
  const result: Record<string, ShiftSymbol> = {};
  const daysInMonth = getDaysInMonth(year, month);

  for (const rule of FIXED_SHIFT_RULES) {
    for (let day = 1; day <= daysInMonth; day++) {
      if (getDayOfWeek(year, month, day) !== rule.dayOfWeek) continue;
      result[`${rule.empId}:${year}-${month}-${day}`] = rule.shiftId;
    }
  }

  return result;
}
