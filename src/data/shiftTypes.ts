import type { ShiftType, ShiftSymbol } from "@/types";

/**
 * 勤務区分 定義一覧
 *
 * 時刻はあくまで目安 — 実運用に合わせて調整してください
 *
 * availableFor の考え方:
 *   "all"      → 正職員・パート両方に表示
 *   "fullTime" → 正職員のみ（パートのセルでは非表示）
 *   "partTime" → パートのみ
 *   dietitianOnly: true → 管理栄養士のみ（availableFor と併用）
 */
export const SHIFT_TYPES: ShiftType[] = [
  {
    id: "早",
    label: "早",
    name: "早番",
    startTime: "07:00",
    endTime: "15:30",
    isWorkDay: true,
    isRestDay: false,
    availableFor: "all",
    dietitianOnly: false,
    textColor: "text-orange-600",
    bgColor: "bg-orange-50",
  },
  {
    id: "日",
    label: "日",
    name: "日勤",
    startTime: "08:30",
    endTime: "17:00",
    isWorkDay: true,
    isRestDay: false,
    availableFor: "all",
    dietitianOnly: false,
    textColor: "text-blue-700",
    bgColor: "bg-blue-50",
  },
  {
    id: "遅",
    label: "遅",
    name: "遅番",
    startTime: "10:30",
    endTime: "19:00",
    isWorkDay: true,
    isRestDay: false,
    availableFor: "fullTime",
    dietitianOnly: false,
    textColor: "text-orange-600",
    bgColor: "bg-orange-50",
  },
  {
    id: "公",
    label: "公",
    name: "公休",
    startTime: null,
    endTime: null,
    isWorkDay: false,
    isRestDay: true,
    availableFor: "fullTime",
    dietitianOnly: false,
    textColor: "text-gray-500",
    bgColor: "bg-gray-50",
  },
  {
    id: "希",
    label: "希",
    name: "希望休",
    startTime: null,
    endTime: null,
    isWorkDay: false,
    isRestDay: true,
    availableFor: "fullTime",
    dietitianOnly: false,
    textColor: "text-red-500",
    bgColor: "bg-red-50",
  },
  {
    id: "出",
    label: "出",
    name: "出勤（休日出勤）",
    startTime: "08:30",
    endTime: "17:00",
    isWorkDay: true,
    isRestDay: false,
    availableFor: "fullTime",
    dietitianOnly: false,
    textColor: "text-sky-700",
    bgColor: "bg-sky-50",
  },
  {
    id: "管",
    label: "管",
    name: "管理業務",
    startTime: "08:30",
    endTime: "17:00",
    isWorkDay: true,
    isRestDay: false,
    availableFor: "fullTime",
    dietitianOnly: true,   // 管理栄養士のみ
    textColor: "text-teal-700",
    bgColor: "bg-teal-50",
  },
  {
    id: "午パ",
    label: "午パ",
    name: "午前パート",
    startTime: "08:30",
    endTime: "13:30",
    isWorkDay: true,
    isRestDay: false,
    availableFor: "partTime",
    dietitianOnly: false,
    textColor: "text-amber-600",
    bgColor: "bg-amber-50",
  },
  {
    id: "遅パ",
    label: "遅パ",
    name: "遅パート",
    startTime: "13:00",
    endTime: "18:00",
    isWorkDay: true,
    isRestDay: false,
    availableFor: "partTime",
    dietitianOnly: false,
    textColor: "text-yellow-600",
    bgColor: "bg-yellow-50",
  },
  {
    id: "有",
    label: "有",
    name: "有給休暇",
    startTime: null,
    endTime: null,
    isWorkDay: false,   // 現場勤務ではない（稼働力・人数カウントから除外）
    isRestDay: false,   // 公休とは別カウント（restTotal に含めない）
    availableFor: "all",
    dietitianOnly: false,
    textColor: "text-emerald-600",
    bgColor: "bg-emerald-50",
  },
  {
    id: "",
    label: "",
    name: "空欄（未割当）",
    startTime: null,
    endTime: null,
    isWorkDay: false,
    isRestDay: false,
    availableFor: "all",
    dietitianOnly: false,
    textColor: "text-gray-300",
    bgColor: "bg-white",
  },
];

/** 記号 → ShiftType のマップ（O(1) 参照用） */
export const SHIFT_TYPE_MAP: Readonly<Record<ShiftSymbol, ShiftType>> =
  Object.fromEntries(SHIFT_TYPES.map((s) => [s.id, s])) as Record<
    ShiftSymbol,
    ShiftType
  >;

/**
 * 職員に表示可能なシフト一覧を返すフィルタ
 * 自動生成・セル入力のセレクタで使用する
 */
export function getAvailableShifts(
  employeeType: import("@/types").EmployeeType,
  isDietitian: boolean
): ShiftType[] {
  return SHIFT_TYPES.filter((s) => {
    if (s.id === "") return false; // 空欄は選択肢から除外
    if (s.availableFor !== "all" && s.availableFor !== employeeType) return false;
    if (s.dietitianOnly && !isDietitian) return false;
    return true;
  });
}
