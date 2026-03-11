"use client";

import { createContext, useContext, useState, useCallback } from "react";
import type { RequestKind, ShiftRequest } from "@/types";

/**
 * 希望入力の状態管理コンテキスト
 *
 * ── ScheduleContext（勤務割当）とは意図的に分離 ──
 *
 * 分離理由:
 *   - 希望情報は「入力フェーズ」で使い、勤務割当は「割当フェーズ」で使う
 *   - 自動作成ロジックは希望を "読み取り専用" で参照し、割当を書き込む
 *   - 分離することで、自動作成が希望を上書きするバグを防ぎやすい
 *
 * キー形式: "${employeeId}:${year}-${month}-${day}"
 * null（なし）はレコード削除で表現し、空エントリを作らない
 *
 * 将来: localStorage 永続化は setRequest 内に追加するだけで対応可能
 */

type RequestRecord = Record<string, RequestKind>;

type RequestContextType = {
  /** 指定セルの希望種別を取得（登録なしは null） */
  getRequest: (
    empId: string,
    year: number,
    month: number,
    day: number
  ) => RequestKind | null;

  /**
   * 指定セルに希望をセット
   * kind=null は「なし」= レコードを削除
   */
  setRequest: (
    empId: string,
    year: number,
    month: number,
    day: number,
    kind: RequestKind | null
  ) => void;

  /**
   * 特定職員・月の全希望を ShiftRequest[] 形式で返す
   * 自動作成ロジック・集計から参照しやすいよう配列に変換して提供
   */
  getMonthRequests: (
    empId: string,
    year: number,
    month: number
  ) => ShiftRequest[];

  /**
   * 特定の日・全職員分の希望を取得
   * 日別集計・警告チェックで使用
   */
  getDayRequests: (
    year: number,
    month: number,
    day: number
  ) => Array<{ employeeId: string; kind: RequestKind }>;

  /**
   * 指定月の希望を Raw Record 形式で返す（保存処理から使用）
   * キー形式: `${empId}:${year}-${month}-${day}`
   */
  getMonthRawRequests: (
    year: number,
    month: number
  ) => Record<string, RequestKind>;

  /**
   * 複数セルの希望を一括ロードする（ストレージ復元から使用）
   * 既存データにマージ（上書き）する
   */
  bulkLoadRequests: (data: Record<string, RequestKind>) => void;
};

const RequestContext = createContext<RequestContextType | null>(null);

function makeKey(
  empId: string,
  year: number,
  month: number,
  day: number
): string {
  return `${empId}:${year}-${month}-${day}`;
}

export function RequestProvider({ children }: { children: React.ReactNode }) {
  const [requests, setRequests] = useState<RequestRecord>({});

  const getRequest = useCallback(
    (empId: string, year: number, month: number, day: number): RequestKind | null =>
      requests[makeKey(empId, year, month, day)] ?? null,
    [requests]
  );

  const setRequest = useCallback(
    (
      empId: string,
      year: number,
      month: number,
      day: number,
      kind: RequestKind | null
    ) => {
      const key = makeKey(empId, year, month, day);
      setRequests((prev) => {
        if (kind === null) {
          // なし = キーを削除（null エントリを残さない）
          const next = { ...prev };
          delete next[key];
          return next;
        }
        return { ...prev, [key]: kind };
      });
    },
    []
  );

  const getMonthRequests = useCallback(
    (empId: string, year: number, month: number): ShiftRequest[] => {
      const prefix = `${empId}:${year}-${month}-`;
      return Object.entries(requests)
        .filter(([k]) => k.startsWith(prefix))
        .map(([k, kind]) => {
          const day = parseInt(k.split("-").pop() ?? "0", 10);
          return { employeeId: empId, year, month, day, kind };
        })
        .sort((a, b) => a.day - b.day);
    },
    [requests]
  );

  const getDayRequests = useCallback(
    (
      year: number,
      month: number,
      day: number
    ): Array<{ employeeId: string; kind: RequestKind }> => {
      const suffix = `:${year}-${month}-${day}`;
      return Object.entries(requests)
        .filter(([k]) => k.endsWith(suffix))
        .map(([k, kind]) => ({
          employeeId: k.replace(suffix, ""),
          kind,
        }));
    },
    [requests]
  );

  const getMonthRawRequests = useCallback(
    (year: number, month: number): Record<string, RequestKind> => {
      const prefix = `${year}-${month}-`;
      const result: Record<string, RequestKind> = {};
      for (const [key, val] of Object.entries(requests)) {
        if (key.includes(prefix)) result[key] = val;
      }
      return result;
    },
    [requests]
  );

  const bulkLoadRequests = useCallback(
    (data: Record<string, RequestKind>) => {
      setRequests((prev) => ({ ...prev, ...data }));
    },
    []
  );

  return (
    <RequestContext.Provider
      value={{
        getRequest,
        setRequest,
        getMonthRequests,
        getDayRequests,
        getMonthRawRequests,
        bulkLoadRequests,
      }}
    >
      {children}
    </RequestContext.Provider>
  );
}

export function useRequest(): RequestContextType {
  const ctx = useContext(RequestContext);
  if (!ctx) throw new Error("useRequest は RequestProvider の内側で使ってください");
  return ctx;
}
