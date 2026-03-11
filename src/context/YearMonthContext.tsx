"use client";

import { createContext, useContext, useState } from "react";
import type { YearMonth } from "@/types";
import { getCurrentYearMonth } from "@/lib/dateUtils";

type YearMonthContextType = {
  yearMonth: YearMonth;
  setYearMonth: (ym: YearMonth) => void;
};

const YearMonthContext = createContext<YearMonthContextType | null>(null);

/**
 * YearMonth 状態プロバイダー
 * page.tsx でルートに配置し、Sidebar・MainContent 両方から参照できる
 * 将来: URL searchParams や localStorage で選択月を永続化する場合もここを変更
 */
export function YearMonthProvider({ children }: { children: React.ReactNode }) {
  // 初回レンダリング時に今月を初期値にする（lazy init）
  const [yearMonth, setYearMonth] = useState<YearMonth>(getCurrentYearMonth);

  return (
    <YearMonthContext.Provider value={{ yearMonth, setYearMonth }}>
      {children}
    </YearMonthContext.Provider>
  );
}

/** 年月コンテキストを取得するフック */
export function useYearMonth(): YearMonthContextType {
  const ctx = useContext(YearMonthContext);
  if (!ctx) throw new Error("useYearMonth は YearMonthProvider の内側で使ってください");
  return ctx;
}
