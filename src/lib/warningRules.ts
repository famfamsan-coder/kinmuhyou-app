/**
 * 勤務表 警告ルール判定
 *
 * 設計方針:
 * - 純関数のみ（React / Context 依存なし）
 * - 自動作成ロジックからも同じ関数を呼び出せる
 * - ルール追加・閾値変更は WarningConfig を変えるだけで対応可能
 *
 * ルール一覧:
 *   HAYABAN_REQUIRED      : 早番が minHayaban 名以上いるか          → error
 *   OSOBAN_REQUIRED       : 遅番が minOsoban 名以上いるか           → error
 *   NIKKIN_SHORT          : 日勤が minNikkin 名以上いるか           → warn
 *   HEADCOUNT_LOW         : 出勤人数が minHeadcount 名以上いるか    → warn
 *   CAPACITY_LOW          : 稼働力が minCapacity 以上あるか         → error
 *   EARLY_SHIFT_INVALID_PREV: 早番担当者の前日が日勤でないか        → error
 *   CONSECUTIVE_OVER_WARN : 連続勤務が maxConsecutiveWarn 日以上    → warn
 *   CONSECUTIVE_OVER_ERROR: 連続勤務が maxConsecutiveError 日以上   → error
 *   REST_SHORTAGE         : 公休が設定日数より少ない                → warn
 *   REST_EXCESS           : 公休が設定日数より多い                  → warn
 */

import type { Employee, ShiftSymbol, WarningItem, WarningLevel } from "@/types";
import type { DayAggregate, EmployeeAggregate } from "@/lib/aggregation";
import { calcConsecutiveWorkDays } from "@/lib/aggregation";

// ─────────────────────────────────────────────
// 設定
// ─────────────────────────────────────────────

export type WarningConfig = {
  /** 1日の最低早番人数（default: 1） */
  minHayaban: number;
  /** 1日の最低遅番人数（default: 1） */
  minOsoban: number;
  /** 1日の最低日勤人数（default: 2） */
  minNikkin: number;
  /**
   * 1日の最低勤務人数（人数ベース・default: 3）
   * 対象: 早/日/遅/午パ/遅パ（管理栄養士・公休・有給は除く）
   */
  minHeadcount: number;
  /**
   * 1日の最低稼働力（廃止・0 = 無効）
   * 稼働力0.5計算を必須判定から除外。minHeadcount のみで判定する。
   */
  minCapacity: number;
  /** 連続勤務の注意ライン（これ以上で warn・default: 5） */
  maxConsecutiveWarn: number;
  /** 連続勤務の上限（これ以上で error・default: 6） */
  maxConsecutiveError: number;
  /** 1日の勤務人数が多すぎる場合に注意を出す閾値（default: 5） */
  maxHeadcountWarn: number;
};

export const DEFAULT_WARNING_CONFIG: WarningConfig = {
  minHayaban: 1,
  minOsoban: 1,
  minNikkin: 2,
  minHeadcount: 3,   // 1日3人以上勤務が基準
  minCapacity: 0,    // 廃止（0 = 無効化）
  maxConsecutiveWarn: 5,
  maxConsecutiveError: 6,
  maxHeadcountWarn: 5, // 5名以上配置の日は注意
};

// ─────────────────────────────────────────────
// ステータス型（日ごとのインジケーター用）
// ─────────────────────────────────────────────

/**
 * 1日のステータス
 * empty  : シフト未入力
 * ok     : 全ルール通過（緑）
 * warn   : 注意あり（黄）
 * error  : 違反あり（赤）
 */
export type DayStatus = "empty" | "ok" | "warn" | "error";

// ─────────────────────────────────────────────
// ヘルパー
// ─────────────────────────────────────────────

function w(
  level: WarningLevel,
  code: string,
  message: string,
  employeeId?: string,
  day?: number
): WarningItem {
  return { level, code, message, employeeId, day };
}

/** 月/日 の表示文字列 */
function d(month: number, day: number): string {
  return `${month}/${day}`;
}

// ─────────────────────────────────────────────
// ルール関数（単体テスト可能な純関数）
// ─────────────────────────────────────────────

/**
 * ルール1〜5: 1日のスタッフィングチェック
 * 空白日（totalHeadcount=0）はスキップしてよい
 */
export function checkDayStaffing(
  month: number,
  agg: DayAggregate,
  cfg: WarningConfig
): WarningItem[] {
  const out: WarningItem[] = [];
  const label = d(month, agg.day);

  // Rule 1: 早番人数
  const hayaban = agg.shiftHeadcount["早"] ?? 0;
  if (hayaban < cfg.minHayaban) {
    out.push(w("error", "HAYABAN_REQUIRED",
      `${label}：早番が不足しています（${hayaban}名 / 必要${cfg.minHayaban}名）`,
      undefined, agg.day));
  }

  // Rule 2: 遅番人数
  const osoban = (agg.shiftHeadcount as Record<string, number>)["遅"] ?? 0;
  if (osoban < cfg.minOsoban) {
    out.push(w("error", "OSOBAN_REQUIRED",
      `${label}：遅番が不足しています（${osoban}名 / 必要${cfg.minOsoban}名）`,
      undefined, agg.day));
  }

  // Rule 3: 日勤人数
  const nikkin = agg.shiftHeadcount["日"] ?? 0;
  if (nikkin < cfg.minNikkin) {
    out.push(w("warn", "NIKKIN_SHORT",
      `${label}：日勤が少ない可能性があります（${nikkin}名 / 目標${cfg.minNikkin}名）`,
      undefined, agg.day));
  }

  // Rule 4: 勤務人数（人数ベース・主要判定基準）
  if (agg.totalHeadcount < cfg.minHeadcount) {
    out.push(w("warn", "HEADCOUNT_LOW",
      `${label}：勤務人数が${cfg.minHeadcount}人未満です（現在${agg.totalHeadcount}人）`,
      undefined, agg.day));
  }

  // Rule 5: 稼働力（廃止済み・minCapacity=0 で実質無効）
  if (cfg.minCapacity > 0 && agg.totalCapacity < cfg.minCapacity) {
    out.push(w("error", "CAPACITY_LOW",
      `${label}：稼働力が${cfg.minCapacity}未満です（現在 ${agg.totalCapacity.toFixed(1)}）`,
      undefined, agg.day));
  }

  return out;
}

/**
 * ルール1a: 過剰配置チェック
 * totalHeadcount が maxHeadcountWarn 以上の日を warn で通知する
 */
export function checkOverstaffing(
  month: number,
  agg: DayAggregate,
  cfg: WarningConfig
): WarningItem[] {
  if (agg.totalHeadcount < cfg.maxHeadcountWarn) return [];
  return [w("warn", "OVERSTAFFED",
    `${d(month, agg.day)}：勤務人数が多すぎます（${agg.totalHeadcount}名 / 目安${cfg.maxHeadcountWarn - 1}名以下）`,
    undefined, agg.day)];
}

/**
 * ルール6: 早番前日日勤ルール（必須制約・error）
 *
 * 仕様: 早番の前日は必ず「日勤（日）」でなければならない。
 * 前日が 公/有/希/遅/早/管/午パ/遅パ/空欄 のいずれであっても error。
 *
 * day=1（月初）は前日データなし → 早番があれば必ずエラー。
 * 自動作成では canAssignEarlyShift() で防止済みだが、
 * 手動編集による違反もこのルールで検出する。
 *
 * @deprecated checkHayabanAfterOsoban は廃止。この関数に統合。
 */
export function checkEarlyShiftRule(
  month: number,
  day: number,
  employees: Employee[],
  getShift: (empId: string, day: number) => ShiftSymbol
): WarningItem[] {
  const out: WarningItem[] = [];

  for (const emp of employees) {
    if (getShift(emp.id, day) !== "早") continue;

    if (day < 2) {
      // 月初: 前日データなし → 早番は自動で入れないが手動で入れた場合に検出
      out.push(w("error", "EARLY_SHIFT_INVALID_PREV",
        `${d(month, day)}：${emp.name}さんの早番は無効です（月初は前日シフトを確認できません）`,
        emp.id, day));
      continue;
    }

    const prev = getShift(emp.id, day - 1);
    if (prev !== "日") {
      const prevLabel = prev || "空欄";
      out.push(w("error", "EARLY_SHIFT_INVALID_PREV",
        `${d(month, day)}：${emp.name}さんの早番は無効です（前日「${prevLabel}」→ 前日は日勤である必要があります）`,
        emp.id, day));
    }
  }

  return out;
}

/**
 * ルール7: 連続勤務チェック（週単位ではなく純粋な連続日数）
 *
 * - maxConsecutiveWarn 日以上の連続勤務で warn
 * - maxConsecutiveError 日以上の連続勤務で error
 * - 月をまたぐ連続勤務は当月のデータのみで判定
 *
 * 報告タイミング: 連続が途切れた時点（または月末）に1件だけ出す
 */
export function checkConsecutiveWork(
  year: number,
  month: number,
  emp: Employee,
  getShift: (empId: string, day: number) => ShiftSymbol,
  cfg: WarningConfig
): WarningItem[] {
  const out: WarningItem[] = [];

  // calcConsecutiveWorkDays: day i+1 時点での連続日数を配列で返す（0-indexed）
  const consecutiveDays = calcConsecutiveWorkDays(
    year, month, emp.id, (day) => getShift(emp.id, day)
  );

  for (let i = 0; i < consecutiveDays.length; i++) {
    const streak = consecutiveDays[i];
    if (streak === 0) continue;

    // 連続の終端: 翌日が 0 になるか、月末
    const isStreakEnd =
      i === consecutiveDays.length - 1 || consecutiveDays[i + 1] === 0;
    if (!isStreakEnd) continue;

    const endDay = i + 1;
    const startDay = endDay - streak + 1;
    const startLabel = d(month, startDay);

    if (streak >= cfg.maxConsecutiveError) {
      out.push(w("error", "CONSECUTIVE_OVER_ERROR",
        `${emp.name}さんが${startLabel}から${streak}日連続勤務です`,
        emp.id, startDay));
    } else if (streak >= cfg.maxConsecutiveWarn) {
      out.push(w("warn", "CONSECUTIVE_OVER_WARN",
        `${emp.name}さんが${startLabel}から${streak}日連続勤務です（注意）`,
        emp.id, startDay));
    }
  }

  return out;
}

// ─────────────────────────────────────────────
// メインエントリポイント
// ─────────────────────────────────────────────

/**
 * ルール8: 公休日数チェック（設定公休数との比較）
 *
 * - 実績 < 設定 → warn（不足）
 * - 実績 > 設定 → info（超過）
 * - 管理栄養士はスキップ
 *
 * 公休実績 = shiftCounts["公"] （「有」は含まない）
 */
export function checkRestDays(
  emp: Employee,
  empAgg: EmployeeAggregate,
  getRestTarget: (empId: string) => number
): WarningItem[] {
  if (emp.isDietitian) return [];

  const actual = empAgg.shiftCounts["公"] ?? 0;
  const target = getRestTarget(emp.id);
  const diff = actual - target;

  if (diff < 0) {
    return [w("warn", "REST_SHORTAGE",
      `${emp.name}さんの公休が${Math.abs(diff)}日不足しています（目標${target}日 / 実績${actual}日）`,
      emp.id)];
  }
  if (diff > 0) {
    return [w("warn", "REST_EXCESS",
      `${emp.name}さんの公休が${diff}日超過しています（目標${target}日 / 実績${actual}日）`,
      emp.id)];
  }
  return [];
}

/**
 * 全ルールを実行して WarningItem[] を返す
 *
 * 空の勤務表（全日 totalHeadcount=0）は NOT_GENERATED 1件のみ返す
 * 入力が始まった日から順にチェックし、空白日はスキップする
 *
 * 自動作成ロジックから呼び出す場合も同じシグネチャで使える
 *
 * @param getRestTarget - 職員ごとの目標公休日数を返す関数（省略時は全員 8）
 */
export function detectAllWarnings(
  year: number,
  month: number,
  dayAggregates: DayAggregate[],
  empAggregates: EmployeeAggregate[],
  employees: Employee[],
  getShift: (empId: string, day: number) => ShiftSymbol,
  config: WarningConfig = DEFAULT_WARNING_CONFIG,
  getRestTarget: (empId: string) => number = () => 8
): WarningItem[] {
  const out: WarningItem[] = [];

  // 全日空白の場合は案内のみ
  const hasAnyShift = dayAggregates.some((a) => a.totalHeadcount > 0);
  if (!hasAnyShift) {
    out.push(w("info", "NOT_GENERATED",
      "勤務表がまだ入力されていません。セルをクリックして入力を開始してください。"));
    return out;
  }

  // 日次ルール
  for (const agg of dayAggregates) {
    if (agg.totalHeadcount === 0) continue; // 未入力日はスキップ
    out.push(...checkDayStaffing(month, agg, config));
    out.push(...checkOverstaffing(month, agg, config));
    // 早番前日日勤ルール（必須制約）: 前日が「日」でない早番はすべて error
    out.push(...checkEarlyShiftRule(month, agg.day, employees, getShift));
  }

  // 職員別ルール（連続勤務・公休数）
  employees.forEach((emp, i) => {
    out.push(...checkConsecutiveWork(year, month, emp, getShift, config));
    const empAgg = empAggregates[i];
    if (empAgg) {
      out.push(...checkRestDays(emp, empAgg, getRestTarget));
    }
  });

  // error → warn → info 順、同レベルは日付順にソート
  const ORDER: Record<WarningLevel, number> = { error: 0, warn: 1, info: 2 };
  out.sort((a, b) => {
    const lo = ORDER[a.level] - ORDER[b.level];
    if (lo !== 0) return lo;
    return (a.day ?? 999) - (b.day ?? 999);
  });

  return out;
}

// ─────────────────────────────────────────────
// 日ごとのステータスマップ生成
// ─────────────────────────────────────────────

/**
 * 警告リストから「日 → DayStatus」のマップを生成する
 * DailyTotals のインジケーター行で使用する
 */
export function buildDayStatusMap(
  dayAggregates: DayAggregate[],
  warnings: WarningItem[]
): Record<number, DayStatus> {
  const map: Record<number, DayStatus> = {};

  for (const agg of dayAggregates) {
    map[agg.day] = agg.totalHeadcount === 0 ? "empty" : "ok";
  }

  for (const warning of warnings) {
    if (!warning.day) continue;
    const cur = map[warning.day] ?? "ok";
    if (warning.level === "error") {
      map[warning.day] = "error";
    } else if (warning.level === "warn" && cur === "ok") {
      map[warning.day] = "warn";
    }
  }

  return map;
}
