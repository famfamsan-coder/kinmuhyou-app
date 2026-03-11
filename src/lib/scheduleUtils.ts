import type {
  ShiftAssignment,
  MonthlyScheduleSettings,
  DailySummary,
  EmployeeSummary,
  WarningItem,
  ShiftSymbol,
  Employee,
} from "@/types";
import { SHIFT_TYPE_MAP } from "@/data/shiftTypes";
import { getDaysInMonth } from "@/lib/dateUtils";

/**
 * 勤務表ユーティリティ（集計・警告の土台）
 *
 * この段階では関数シグネチャと基本構造のみ定義する
 * ロジックの詳細は第3段階以降で実装予定
 */

// ─────────────────────────────────────────────
// 集計
// ─────────────────────────────────────────────

/**
 * 日別集計を計算する
 * assignments: 当月の全職員分の ShiftAssignment リスト
 */
export function calcDailySummaries(
  year: number,
  month: number,
  assignments: ShiftAssignment[],
  settings: MonthlyScheduleSettings
): DailySummary[] {
  const totalDays = getDaysInMonth(year, month);

  return Array.from({ length: totalDays }, (_, i) => {
    const day = i + 1;
    const dayAssignments = assignments.filter((a) => a.day === day);

    const counts: Partial<Record<ShiftSymbol, number>> = {};
    let totalWorking = 0;

    for (const a of dayAssignments) {
      const shift = SHIFT_TYPE_MAP[a.shiftId];
      if (!shift) continue;
      counts[a.shiftId] = (counts[a.shiftId] ?? 0) + 1;
      if (shift.isWorkDay) totalWorking++;
    }

    // 必要人数を満たしているか確認
    const isSatisfied = Object.entries(settings.requiredPerDay).every(
      ([shiftId, required]) => {
        if (!required) return true;
        return (counts[shiftId as ShiftSymbol] ?? 0) >= required;
      }
    );

    return { day, counts, totalWorking, isSatisfied };
  });
}

/**
 * 職員別集計を計算する
 */
export function calcEmployeeSummaries(
  employees: Employee[],
  assignments: ShiftAssignment[]
): EmployeeSummary[] {
  return employees.map((emp) => {
    const empAssignments = assignments.filter(
      (a) => a.employeeId === emp.id
    );

    const shiftCounts: Partial<Record<ShiftSymbol, number>> = {};
    let workDays = 0;
    let restDays = 0;

    for (const a of empAssignments) {
      const shift = SHIFT_TYPE_MAP[a.shiftId];
      if (!shift || a.shiftId === "") continue;
      shiftCounts[a.shiftId] = (shiftCounts[a.shiftId] ?? 0) + 1;
      if (shift.isWorkDay) workDays++;
      if (shift.isRestDay) restDays++;
    }

    return { employeeId: emp.id, shiftCounts, workDays, restDays };
  });
}

// ─────────────────────────────────────────────
// 警告チェック（スタブ — 第3段階以降で本実装）
// ─────────────────────────────────────────────

/**
 * ルール違反・警告を検出する
 * 現段階では未生成チェックのみ実装
 */
export function detectWarnings(
  assignments: ShiftAssignment[],
  _settings: MonthlyScheduleSettings
): WarningItem[] {
  const warnings: WarningItem[] = [];

  if (assignments.length === 0) {
    warnings.push({
      level: "info",
      code: "NOT_GENERATED",
      message: "勤務表が未生成です。生成ボタンを押してください。",
    });
  }

  // TODO: 以下のルールを第3段階以降で実装
  // - SHORT_STAFF    : 必要人数未満の日
  // - CONSECUTIVE    : 連続勤務 X 日超過
  // - REST_COUNT     : 公休日数不足
  // - REQUEST_IGNORED: 希望休が反映されなかった
  // - DIETITIAN_RULE : 管理栄養士固有のルール

  return warnings;
}

// ─────────────────────────────────────────────
// 月次設定のデフォルト値
// ─────────────────────────────────────────────

/**
 * 月次設定の初期値を生成するファクトリ
 * 画面で変更するまでの暫定値として使う
 */
export function createDefaultSettings(
  year: number,
  month: number
): MonthlyScheduleSettings {
  return {
    year,
    month,
    requiredPerDay: {
      早: 1,
      日: 2,
      遅: 1,
    },
    holidays: [],
    notes: "",
  };
}
