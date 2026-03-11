"use client";

import { createContext, useContext, useState, useCallback } from "react";
import type { ShiftSymbol } from "@/types";

/**
 * 勤務表セル割り当ての状態管理コンテキスト
 *
 * キー形式: "${employeeId}:${year}-${month}-${day}"
 * 全月分を1つの Record に格納するため、月切り替え時もデータが消えない
 *
 * 将来: localStorage への永続化、Supabase への保存は
 *       このコンテキスト内の setShift / loadSchedule を拡張するだけで対応可能
 */

type AssignmentRecord = Record<string, ShiftSymbol>;

type ScheduleContextType = {
  /** 指定セルの勤務記号を取得（未入力は空文字 ""） */
  getShift: (empId: string, year: number, month: number, day: number) => ShiftSymbol;
  /** 指定セルに勤務記号をセット（"" で空欄クリア） */
  setShift: (empId: string, year: number, month: number, day: number, shiftId: ShiftSymbol) => void;
  /**
   * 複数セルを一括で割り当てる（自動作成・ロードから使用）
   * 既存の割り当てにマージする（上書き）。単一の setState で完結するため
   * 大量更新でも再レンダリングは1回で済む。
   */
  bulkSetShift: (newAssignments: Record<string, ShiftSymbol>) => void;
  /**
   * 指定月のエントリを返す（保存処理から使用）
   * キー形式: `${empId}:${year}-${month}-${day}`
   */
  getMonthAssignments: (year: number, month: number) => Record<string, ShiftSymbol>;
};

const ScheduleContext = createContext<ScheduleContextType | null>(null);

function makeKey(empId: string, year: number, month: number, day: number): string {
  return `${empId}:${year}-${month}-${day}`;
}

export function ScheduleProvider({ children }: { children: React.ReactNode }) {
  const [assignments, setAssignments] = useState<AssignmentRecord>({});

  const getShift = useCallback(
    (empId: string, year: number, month: number, day: number): ShiftSymbol =>
      assignments[makeKey(empId, year, month, day)] ?? "",
    [assignments]
  );

  const setShift = useCallback(
    (
      empId: string,
      year: number,
      month: number,
      day: number,
      shiftId: ShiftSymbol
    ) => {
      setAssignments((prev) => ({
        ...prev,
        [makeKey(empId, year, month, day)]: shiftId,
      }));
    },
    []
  );

  const bulkSetShift = useCallback(
    (newAssignments: Record<string, ShiftSymbol>) => {
      // 既存の割り当てに上書きマージ（単一の setState = 再レンダリング1回）
      setAssignments((prev) => ({ ...prev, ...newAssignments }));
    },
    []
  );

  const getMonthAssignments = useCallback(
    (year: number, month: number): Record<string, ShiftSymbol> => {
      // キー形式 "${empId}:${year}-${month}-${day}" から対象月のみ抽出
      const prefix = `${year}-${month}-`;
      const result: Record<string, ShiftSymbol> = {};
      for (const [key, val] of Object.entries(assignments)) {
        if (key.includes(prefix)) result[key] = val;
      }
      return result;
    },
    [assignments]
  );

  return (
    <ScheduleContext.Provider value={{ getShift, setShift, bulkSetShift, getMonthAssignments }}>
      {children}
    </ScheduleContext.Provider>
  );
}

export function useSchedule(): ScheduleContextType {
  const ctx = useContext(ScheduleContext);
  if (!ctx) throw new Error("useSchedule は ScheduleProvider の内側で使ってください");
  return ctx;
}
