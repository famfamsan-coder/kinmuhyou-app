import type { YearMonth } from "@/types";

/**
 * 日付ユーティリティ
 *
 * Date オブジェクトへの依存を最小化し、year/month/day の数値で扱う
 * テストしやすく、タイムゾーンの影響を受けにくい設計
 */

/** 曜日ラベル（0=日曜始まり） */
export const WEEKDAY_LABELS = ["日", "月", "火", "水", "木", "金", "土"] as const;
export type WeekdayLabel = (typeof WEEKDAY_LABELS)[number];

/** その月の日数を返す */
export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/** 指定日の曜日インデックスを返す（0=日曜） */
export function getDayOfWeek(year: number, month: number, day: number): number {
  return new Date(year, month - 1, day).getDay();
}

/** 指定日の曜日ラベルを返す */
export function getWeekdayLabel(
  year: number,
  month: number,
  day: number
): WeekdayLabel {
  return WEEKDAY_LABELS[getDayOfWeek(year, month, day)];
}

/** 土曜か */
export function isSaturday(year: number, month: number, day: number): boolean {
  return getDayOfWeek(year, month, day) === 6;
}

/** 日曜か */
export function isSunday(year: number, month: number, day: number): boolean {
  return getDayOfWeek(year, month, day) === 0;
}

/** 週末（土日）か */
export function isWeekend(year: number, month: number, day: number): boolean {
  const dow = getDayOfWeek(year, month, day);
  return dow === 0 || dow === 6;
}

/**
 * その月の全日（1始まりの配列）を返す
 * 例: getDaysArray(2026, 3) → [1, 2, ..., 31]
 */
export function getDaysArray(year: number, month: number): number[] {
  const total = getDaysInMonth(year, month);
  return Array.from({ length: total }, (_, i) => i + 1);
}

/** 前月の YearMonth を返す */
export function getPrevMonth(ym: YearMonth): YearMonth {
  if (ym.month === 1) return { year: ym.year - 1, month: 12 };
  return { year: ym.year, month: ym.month - 1 };
}

/** 翌月の YearMonth を返す */
export function getNextMonth(ym: YearMonth): YearMonth {
  if (ym.month === 12) return { year: ym.year + 1, month: 1 };
  return { year: ym.year, month: ym.month + 1 };
}

/** YearMonth を "2026年3月" の形式に変換 */
export function formatYearMonth(ym: YearMonth): string {
  return `${ym.year}年${ym.month}月`;
}

/** 現在の YearMonth を返す */
export function getCurrentYearMonth(): YearMonth {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

/**
 * 連続勤務日数を計算する（集計・警告で使用）
 * assignments: 対象職員の当月 ShiftAssignment リスト
 * day        : 調べたい日（その日までの連続日数を返す）
 * isWorkDay  : shiftId → isWorkDay のルックアップ関数
 */
export function countConsecutiveWorkDays(
  assignments: { day: number; shiftId: string }[],
  day: number,
  isWorkDay: (shiftId: string) => boolean
): number {
  let count = 0;
  for (let d = day; d >= 1; d--) {
    const a = assignments.find((x) => x.day === d);
    if (!a || !isWorkDay(a.shiftId)) break;
    count++;
  }
  return count;
}
