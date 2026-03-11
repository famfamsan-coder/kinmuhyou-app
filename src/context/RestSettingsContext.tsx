"use client";

import { createContext, useContext, useState, useCallback } from "react";

/**
 * 職員別・月別の目標公休日数を管理するコンテキスト
 *
 * キー形式: "${empId}:${year}-${month}"
 * 未設定の場合は DEFAULT_REST_TARGET を返す
 *
 * ScheduleContext・RequestContext と同じパターンで設計:
 *   - 全月分を1つの Record に保持
 *   - 月切り替え時もデータが消えない
 *   - localStorage への保存は repository.ts 経由
 */

type RestSettingsRecord = Record<string, number>;

type RestSettingsContextType = {
  /** 指定職員・月の目標公休日数を返す（未設定なら DEFAULT_REST_TARGET） */
  getRestTarget: (empId: string, year: number, month: number) => number;
  /** 指定職員・月の目標公休日数をセット */
  setRestTarget: (empId: string, year: number, month: number, count: number) => void;
  /** 指定月の全設定を Record 形式で返す（保存用） */
  getMonthRestSettings: (year: number, month: number) => Record<string, number>;
  /** 一括ロード（ストレージ復元から使用） */
  bulkLoadRestSettings: (data: Record<string, number>) => void;
};

const RestSettingsContext = createContext<RestSettingsContextType | null>(null);

function makeKey(empId: string, year: number, month: number): string {
  return `${empId}:${year}-${month}`;
}

/** 未設定時のデフォルト目標公休日数 */
export const DEFAULT_REST_TARGET = 8;

export function RestSettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<RestSettingsRecord>({});

  const getRestTarget = useCallback(
    (empId: string, year: number, month: number): number =>
      settings[makeKey(empId, year, month)] ?? DEFAULT_REST_TARGET,
    [settings]
  );

  const setRestTarget = useCallback(
    (empId: string, year: number, month: number, count: number) => {
      setSettings((prev) => ({
        ...prev,
        [makeKey(empId, year, month)]: count,
      }));
    },
    []
  );

  const getMonthRestSettings = useCallback(
    (year: number, month: number): Record<string, number> => {
      const suffix = `:${year}-${month}`;
      const result: Record<string, number> = {};
      for (const [key, val] of Object.entries(settings)) {
        if (key.endsWith(suffix)) result[key] = val;
      }
      return result;
    },
    [settings]
  );

  const bulkLoadRestSettings = useCallback(
    (data: Record<string, number>) => {
      setSettings((prev) => ({ ...prev, ...data }));
    },
    []
  );

  return (
    <RestSettingsContext.Provider
      value={{ getRestTarget, setRestTarget, getMonthRestSettings, bulkLoadRestSettings }}
    >
      {children}
    </RestSettingsContext.Provider>
  );
}

export function useRestSettings(): RestSettingsContextType {
  const ctx = useContext(RestSettingsContext);
  if (!ctx) throw new Error("useRestSettings は RestSettingsProvider の内側で使ってください");
  return ctx;
}
