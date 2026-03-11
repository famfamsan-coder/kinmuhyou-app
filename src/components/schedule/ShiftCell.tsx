"use client";

import { useState } from "react";
import type { Employee, ShiftSymbol } from "@/types";
import { useSchedule } from "@/context/ScheduleContext";
import { useRequest } from "@/context/RequestContext";
import { getDayCellBgClass } from "@/lib/tableStyles";
import ShiftPicker from "@/components/ui/ShiftPicker";

/**
 * セルのテキスト色マップ
 * Tailwind JIT のために文字列リテラルで全クラスを記述する
 */
const SHIFT_TEXT_COLOR: Record<string, string> = {
  早: "text-orange-600",
  日: "text-blue-700",
  遅: "text-purple-600",
  公: "text-gray-500",
  希: "text-red-600",
  出: "text-sky-700",
  管: "text-green-700",
  午パ: "text-amber-600",
  遅パ: "text-yellow-600",
  有: "text-emerald-600",
};

/**
 * 希望インジケーターのドット色
 * セルの右上隅に小さい●を表示して希望の有無を伝える
 */
const REQUEST_DOT_COLOR = {
  希望休: "bg-red-400",
  出勤希望: "bg-blue-400",
  通常公休: "bg-gray-400",
} as const;

type PickerPos = { x: number; y: number };

type Props = {
  employee: Employee;
  year: number;
  month: number;
  day: number;
  /** 曜日インデックス（0=日曜） */
  dow: number;
  isEvenRow: boolean;
  /** パート職員の先頭行などの追加ボーダークラス */
  extraClass?: string;
};

/**
 * ShiftCell — 勤務表の1セル
 *
 * 責務:
 *   - ScheduleContext からシフト値を取得して表示
 *   - RequestContext から希望情報を読み取り、右上に●インジケーターを表示
 *     （RequestContext への書き込みは行わない — 読み取り専用）
 *   - クリックで ShiftPicker を開く
 *   - ShiftPicker での選択を ScheduleContext に書き込む
 *
 * 2つのコンテキストを橋渡しする唯一の場所:
 *   勤務割当と希望情報は別々に管理されているが、
 *   ここで重ねて表示することで「希望が反映されたか」をひと目で確認できる
 */
export default function ShiftCell({
  employee,
  year,
  month,
  day,
  dow,
  isEvenRow,
  extraClass = "",
}: Props) {
  const { getShift, setShift } = useSchedule();
  const { getRequest } = useRequest();
  const [pickerPos, setPickerPos] = useState<PickerPos | null>(null);

  const shiftId = getShift(employee.id, year, month, day);
  const request = getRequest(employee.id, year, month, day);
  const textColor = SHIFT_TEXT_COLOR[shiftId] ?? "";
  const dotColor = request ? REQUEST_DOT_COLOR[request] : null;

  function handleClick(e: React.MouseEvent<HTMLTableCellElement>) {
    e.stopPropagation();

    if (pickerPos) {
      setPickerPos(null);
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const pickerW = 200;
    const pickerH = 160;

    const x = Math.min(rect.left, window.innerWidth - pickerW - 8);
    const y =
      rect.bottom + pickerH > window.innerHeight
        ? Math.max(8, rect.top - pickerH - 2)
        : rect.bottom + 2;

    setPickerPos({ x, y });
  }

  function handleSelect(newShiftId: ShiftSymbol) {
    setShift(employee.id, year, month, day, newShiftId);
    setPickerPos(null);
  }

  return (
    <td
      onClick={handleClick}
      className={`relative border border-gray-200 text-center
                  cursor-pointer select-none
                  w-8 min-w-[2rem] h-8
                  hover:ring-2 hover:ring-inset hover:ring-blue-300
                  transition-colors
                  ${getDayCellBgClass(dow, isEvenRow)}
                  ${extraClass}`}
    >
      {/* シフト記号 */}
      {shiftId !== "" && (
        <span className={`text-xs font-bold leading-none ${textColor}`}>
          {shiftId}
        </span>
      )}

      {/* 希望インジケーター（右上の小ドット）
          勤務割当と希望の一致・不一致をひと目で確認できるようにする */}
      {dotColor && (
        <span
          className={`absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full ${dotColor}`}
          title={`希望: ${request}`}
        />
      )}

      {/* シフトピッカー */}
      {pickerPos && (
        <ShiftPicker
          employee={employee}
          day={day}
          position={pickerPos}
          currentShift={shiftId}
          onSelect={handleSelect}
          onClose={() => setPickerPos(null)}
        />
      )}
    </td>
  );
}
