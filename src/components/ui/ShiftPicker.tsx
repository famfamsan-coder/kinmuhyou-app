"use client";

import { useEffect, useRef } from "react";
import type { Employee, ShiftSymbol } from "@/types";
import { getAvailableShifts } from "@/data/shiftTypes";

/**
 * ピッカーボタンのスタイル定義
 *
 * Tailwind は動的クラス名を検出できないため、
 * このオブジェクトに使うクラスを文字列リテラルで全列挙する
 */
const BUTTON_STYLES: Record<string, string> = {
  早: "bg-orange-50  text-orange-700  border-orange-300  hover:bg-orange-100",
  日: "bg-blue-50    text-blue-700    border-blue-300    hover:bg-blue-100",
  遅: "bg-purple-50  text-purple-700  border-purple-300  hover:bg-purple-100",
  公: "bg-gray-100   text-gray-600    border-gray-300    hover:bg-gray-200",
  希: "bg-red-50     text-red-600     border-red-300     hover:bg-red-100",
  出: "bg-sky-50     text-sky-700     border-sky-300     hover:bg-sky-100",
  管: "bg-green-50   text-green-700   border-green-300   hover:bg-green-100",
  午パ: "bg-amber-50  text-amber-700  border-amber-300   hover:bg-amber-100",
  遅パ: "bg-yellow-50 text-yellow-700 border-yellow-300  hover:bg-yellow-100",
  有: "bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100",
  "": "bg-white text-gray-400 border-gray-200 hover:bg-gray-50",
};

type Props = {
  employee: Employee;
  day: number;
  /** position: fixed の座標 */
  position: { x: number; y: number };
  /** 現在のセルの勤務記号（選択中表示に使用） */
  currentShift: ShiftSymbol;
  onSelect: (shiftId: ShiftSymbol) => void;
  onClose: () => void;
};

/**
 * ShiftPicker
 *
 * position: fixed でテーブルの overflow 制約の外に描画する
 * バックドロップクリックで閉じる（クリック透過しない設計 = 1クリックで閉じ、再クリックで開く）
 */
export default function ShiftPicker({
  employee,
  day,
  position,
  currentShift,
  onSelect,
  onClose,
}: Props) {
  const panelRef = useRef<HTMLDivElement>(null);

  // Escape キーで閉じる
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const available = getAvailableShifts(employee.employeeType, employee.isDietitian);

  return (
    <>
      {/* 透明バックドロップ — クリックで閉じる */}
      <div
        className="fixed inset-0 z-40"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* ピッカーパネル */}
      <div
        ref={panelRef}
        className="fixed z-50 bg-white border border-gray-300 rounded-lg shadow-2xl"
        style={{ left: position.x, top: position.y, minWidth: "192px" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ヘッダー */}
        <div className="px-3 py-1.5 border-b border-gray-100 flex items-center gap-2">
          <span className="text-xs font-semibold text-gray-700">{employee.name}</span>
          <span className="text-xs text-gray-400">{day}日</span>
          <button
            onClick={onClose}
            className="ml-auto text-gray-300 hover:text-gray-500 text-sm leading-none"
            aria-label="閉じる"
          >
            ✕
          </button>
        </div>

        {/* 勤務区分ボタングリッド */}
        <div className="p-2 grid grid-cols-3 gap-1">
          {available.map((shift) => {
            const isActive = currentShift === shift.id;
            return (
              <button
                key={shift.id}
                onClick={() => onSelect(shift.id)}
                title={shift.name}
                className={`px-1 py-2 text-xs font-bold rounded border transition-colors
                            ${BUTTON_STYLES[shift.id] ?? "bg-gray-50 text-gray-600 border-gray-200"}
                            ${isActive ? "ring-2 ring-blue-500 ring-offset-1" : ""}`}
              >
                {shift.label}
                <div className={`text-xs font-normal leading-tight mt-0.5
                                 ${isActive ? "" : "opacity-60"}`}>
                  {shift.name.replace("（休日出勤）", "")}
                </div>
              </button>
            );
          })}

          {/* 空欄クリアボタン */}
          <button
            onClick={() => onSelect("")}
            className={`px-1 py-2 text-xs rounded border transition-colors
                        ${BUTTON_STYLES[""]}
                        ${currentShift === "" ? "ring-2 ring-blue-500 ring-offset-1" : ""}`}
          >
            空欄
            <div className="text-xs font-normal leading-tight mt-0.5 opacity-60">
              クリア
            </div>
          </button>
        </div>
      </div>
    </>
  );
}
