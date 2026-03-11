/**
 * 勤務表テーブルの曜日別スタイル定義
 * ScheduleTable / RequestInput / DailyTotals で共用する
 */

/** 曜日インデックス（0=日, 6=土）からヘッダーセルの追加クラスを返す */
export function getDayHeaderClass(dow: number): string {
  if (dow === 0) return "bg-red-700";   // 日曜
  if (dow === 6) return "bg-blue-900";  // 土曜
  return "bg-blue-800";                 // 平日
}

/** 希望入力テーブル用ヘッダー色（グレー系） */
export function getRequestHeaderClass(dow: number): string {
  if (dow === 0) return "bg-red-700";
  if (dow === 6) return "bg-slate-700";
  return "bg-slate-600";
}

/** 曜日インデックスからボディセルの背景クラスを返す（行縞と組み合わせる） */
export function getDayCellBgClass(dow: number, isEvenRow: boolean): string {
  if (dow === 0) return "bg-red-50";   // 日曜
  if (dow === 6) return "bg-sky-50";   // 土曜
  return isEvenRow ? "bg-white" : "bg-gray-50";
}

/** 曜日インデックスからヘッダーの曜日テキストカラーを返す */
export function getDowTextClass(dow: number): string {
  if (dow === 0) return "text-red-200";
  if (dow === 6) return "text-blue-200";
  return "text-blue-300";
}

/** 名前列の sticky 用背景クラス（行の偶奇に合わせる） */
export function getNameCellBgClass(isEvenRow: boolean): string {
  return isEvenRow ? "bg-white" : "bg-gray-50";
}
