/**
 * 勤務表アプリ 型定義
 *
 * 設計方針:
 * - ID は string（将来 Supabase UUID に対応）
 * - 日付は year/month/day の数値分割（Date オブジェクト非依存）
 * - 集計・警告・自動作成の入力になる型は "読み取り専用フィールド" を明記
 * - パート/正職員/管理栄養士の区別を型レベルで扱える設計
 */

// ─────────────────────────────────────────────
// 職員
// ─────────────────────────────────────────────

/** 雇用形態 */
export type EmployeeType = "fullTime" | "partTime";

/**
 * 職員マスタ
 * isDietitian: 管理栄養士フラグ（勤務記号「管」の使用可否・特別ルール適用に使う）
 * order: 勤務表での固定表示順
 */
export type Employee = {
  id: string;
  order: number;
  name: string;
  employeeType: EmployeeType;
  isDietitian: boolean;
};

// ─────────────────────────────────────────────
// 勤務区分
// ─────────────────────────────────────────────

/**
 * 勤務記号の識別子
 * 空欄は "" で表現（未割当 or 非対象日）
 *
 * 有: 有給休暇
 *   - 勤務日ではない（isWorkDay=false）
 *   - 公休とは別カウント（isRestDay=false）
 *   - 集計では paidLeaveTotal として独立してカウントする
 */
export type ShiftSymbol =
  | "早"
  | "日"
  | "遅"
  | "公"
  | "希"
  | "出"
  | "管"
  | "午パ"
  | "遅パ"
  | "有"
  | "";

/**
 * 勤務区分定義
 *
 * isWorkDay   : 出勤扱い（集計・連勤カウントに含める）
 * isRestDay   : 休日扱い（公休・希望休のカウントに含める）
 * availableFor: どの雇用形態に表示・適用可能か
 * dietitianOnly: true の場合、管理栄養士のみ使用可能
 */
export type ShiftType = {
  id: ShiftSymbol;
  label: string;    // セルに表示する文字（記号と同じことが多い）
  name: string;     // フルネーム（凡例・設定画面で使用）
  startTime: string | null; // "HH:mm" / 休日系は null
  endTime: string | null;   // "HH:mm" / 休日系は null
  isWorkDay: boolean;
  isRestDay: boolean;
  availableFor: EmployeeType | "all";
  dietitianOnly: boolean;
  /** Tailwind テキストカラークラス（例: "text-blue-600"） */
  textColor: string;
  /** Tailwind 背景カラークラス（例: "bg-blue-50"） */
  bgColor: string;
};

// ─────────────────────────────────────────────
// 希望入力
// ─────────────────────────────────────────────

/**
 * 希望の種別（3種類 + null=なし）
 *
 * - 希望休   : 自動作成時にその日に勤務を入れない
 * - 出勤希望 : 自動作成時に優先配置の候補にする
 * - 通常公休 : 毎週の法定休みなど、ルーティンの公休
 * - null     : 希望なし（レコードが存在しない状態と同義）
 *
 * NOTE: "シフト指定" は将来の拡張として予約（現在は未使用）
 */
export type RequestKind = "希望休" | "出勤希望" | "通常公休";

/**
 * 1職員 × 1日の希望情報
 * kind=null の場合はレコード自体を削除して表現する（保存時の空データを減らす）
 */
export type ShiftRequest = {
  employeeId: string;
  year: number;
  month: number;
  day: number;
  kind: RequestKind;
};

// ─────────────────────────────────────────────
// 勤務表
// ─────────────────────────────────────────────

/**
 * 勤務表の1セル（職員 × 日）
 * isManualOverride: 自動生成後に手動修正されたセル
 * lockedBy: "request"=希望入力に基づくロック / "manual"=手動ロック
 */
export type ShiftAssignment = {
  employeeId: string;
  year: number;
  month: number;
  day: number;
  shiftId: ShiftSymbol;
  isManualOverride: boolean;
  lockedBy?: "request" | "manual";
};

// ─────────────────────────────────────────────
// 月次設定
// ─────────────────────────────────────────────

/**
 * 1日あたりの必要人数設定（シフト種別ごと）
 * キーは ShiftSymbol
 */
export type RequiredPerDay = Partial<Record<ShiftSymbol, number>>;

/**
 * 月次設定
 * holidays: その月の法定休日・施設休業日の日付（1始まり）
 */
export type MonthlyScheduleSettings = {
  year: number;
  month: number;
  requiredPerDay: RequiredPerDay;
  holidays: number[];
  notes: string;
};

// ─────────────────────────────────────────────
// 月次勤務表全体
// ─────────────────────────────────────────────

export type YearMonth = {
  year: number;
  month: number; // 1–12
};

/**
 * 月次勤務表
 * generatedAt: 自動生成日時（ISO文字列）/ null=未生成
 */
export type MonthlySchedule = {
  yearMonth: YearMonth;
  assignments: ShiftAssignment[];
  settings: MonthlyScheduleSettings;
  generatedAt: string | null;
};

// ─────────────────────────────────────────────
// 集計
// ─────────────────────────────────────────────

/**
 * 日別集計（1日分）
 * counts: シフト記号 → 人数
 * isSatisfied: requiredPerDay をすべて満たしているか
 */
export type DailySummary = {
  day: number;
  counts: Partial<Record<ShiftSymbol, number>>;
  totalWorking: number;
  isSatisfied: boolean;
};

/**
 * 職員別集計（1ヶ月分）
 * shiftCounts: シフト記号 → 回数
 * workDays   : 出勤日数（isWorkDay=true のシフト合計）
 * restDays   : 休日数（isRestDay=true のシフト合計）
 */
export type EmployeeSummary = {
  employeeId: string;
  shiftCounts: Partial<Record<ShiftSymbol, number>>;
  workDays: number;
  restDays: number;
};

// ─────────────────────────────────────────────
// 警告
// ─────────────────────────────────────────────

export type WarningLevel = "error" | "warn" | "info";

/**
 * 警告・ルール違反アイテム
 * code: ルール識別子（将来的にフィルタ・ソートに使う）
 *   例: "SHORT_STAFF" / "CONSECUTIVE_WORK" / "REST_COUNT" / "REQUEST_IGNORED"
 */
export type WarningItem = {
  level: WarningLevel;
  code: string;
  message: string;
  employeeId?: string;
  day?: number;
};
