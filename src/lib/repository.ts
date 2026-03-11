/**
 * データ永続化リポジトリ
 *
 * [役割の分離]
 *   repository.ts  … 「何を保存するか」「キー設計」「型変換」
 *   storage.ts     … 「どのストレージに保存するか」（localStorage / Supabase など）
 *
 * [Supabase 移行時の差し替えポイント]
 *   1. storage.ts のドライバーを supabaseDriver に切り替える
 *   2. または、各関数の内部実装を Supabase クライアント呼び出しに置き換える
 *   3. この repository.ts の関数シグネチャ（引数・戻り値の型）は変えない
 *      → 呼び出し元（Context・Component）は一切変更不要
 *
 * [キー設計]
 *   kinmu:schedule:${year}-${month}   … 月次勤務割当
 *   kinmu:requests:${year}-${month}   … 月次希望入力
 *   kinmu:lastYearMonth               … 最後に表示した年月
 *
 * [データ分離の方法]
 *   ScheduleContext / RequestContext は全月のデータを1つの Record に保持している。
 *   save 時: キー `${empId}:${year}-${month}-${day}` を月でフィルタして月単位で保存。
 *   load 時: その月のエントリだけ返す → Context が既存データに mergeSetShift する。
 */

import { storage, STORAGE_KEYS } from "@/lib/storage";
import type { ShiftSymbol, RequestKind } from "@/types";
import type { YearMonth } from "@/types";

// ─────────────────────────────────────────────
// 月次勤務割当
// ─────────────────────────────────────────────

/**
 * 指定月の勤務割当を保存する
 *
 * @param assignments - ScheduleContext の全エントリ（全月分）
 *                      内部でこの月のエントリだけに絞り込んで保存する
 */
export async function saveMonthSchedule(
  year: number,
  month: number,
  assignments: Record<string, ShiftSymbol>
): Promise<void> {
  const prefix = `${year}-${month}-`;
  const monthData: Record<string, ShiftSymbol> = {};
  for (const [key, val] of Object.entries(assignments)) {
    if (key.includes(prefix)) monthData[key] = val;
  }
  await storage.set(STORAGE_KEYS.schedule(year, month), monthData);
}

/**
 * 指定月の勤務割当を読み込む
 *
 * @returns 月のエントリのみの Record（未保存なら空 {}）
 */
export async function loadMonthSchedule(
  year: number,
  month: number
): Promise<Record<string, ShiftSymbol>> {
  return (
    (await storage.get<Record<string, ShiftSymbol>>(
      STORAGE_KEYS.schedule(year, month)
    )) ?? {}
  );
}

// ─────────────────────────────────────────────
// 月次希望入力
// ─────────────────────────────────────────────

/**
 * 指定月の希望情報を保存する
 *
 * @param requests - RequestContext の全エントリ（全月分）
 */
export async function saveMonthRequests(
  year: number,
  month: number,
  requests: Record<string, RequestKind>
): Promise<void> {
  const prefix = `${year}-${month}-`;
  const monthData: Record<string, RequestKind> = {};
  for (const [key, val] of Object.entries(requests)) {
    if (key.includes(prefix)) monthData[key] = val;
  }
  await storage.set(STORAGE_KEYS.requests(year, month), monthData);
}

/**
 * 指定月の希望情報を読み込む
 *
 * @returns 月のエントリのみの Record（未保存なら空 {}）
 */
export async function loadMonthRequests(
  year: number,
  month: number
): Promise<Record<string, RequestKind>> {
  return (
    (await storage.get<Record<string, RequestKind>>(
      STORAGE_KEYS.requests(year, month)
    )) ?? {}
  );
}

// ─────────────────────────────────────────────
// 職員別目標公休日数
// ─────────────────────────────────────────────

/**
 * 指定月の目標公休設定を保存する
 *
 * キー形式: "${empId}:${year}-${month}"
 */
export async function saveRestSettings(
  year: number,
  month: number,
  data: Record<string, number>
): Promise<void> {
  await storage.set(STORAGE_KEYS.restSettings(year, month), data);
}

/**
 * 指定月の目標公休設定を読み込む
 *
 * @returns 月の設定 Record（未保存なら空 {}）
 */
export async function loadRestSettings(
  year: number,
  month: number
): Promise<Record<string, number>> {
  return (
    (await storage.get<Record<string, number>>(
      STORAGE_KEYS.restSettings(year, month)
    )) ?? {}
  );
}

// ─────────────────────────────────────────────
// 最後に表示した年月（画面復元用）
// ─────────────────────────────────────────────

const LAST_YEAR_MONTH_KEY = "kinmu:lastYearMonth" as const;

/** 最後に選択した年月を保存する */
export async function saveLastYearMonth(ym: YearMonth): Promise<void> {
  await storage.set(LAST_YEAR_MONTH_KEY, ym);
}

/** 最後に選択した年月を読み込む（未保存なら null） */
export async function loadLastYearMonth(): Promise<YearMonth | null> {
  return storage.get<YearMonth>(LAST_YEAR_MONTH_KEY);
}
