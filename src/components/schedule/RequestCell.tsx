"use client";

import type { Employee, RequestKind } from "@/types";
import { useRequest } from "@/context/RequestContext";
import { getDayCellBgClass } from "@/lib/tableStyles";

/**
 * 希望種別のサイクル順（クリックで次の状態へ進む）
 * null（なし）→ 希望休 → 出勤希望 → 通常公休 → null（なし）
 */
const CYCLE: (RequestKind | null)[] = ["希望休", "出勤希望", "通常公休", null];

/** 各希望種別のセル表示スタイル定義 */
const REQUEST_STYLE: Record<
  RequestKind,
  { label: string; cellClass: string; textClass: string; title: string }
> = {
  希望休: {
    label: "休",
    cellClass: "bg-red-100",
    textClass: "text-red-700 font-bold",
    title: "希望休 — クリックで「出勤希望」へ",
  },
  出勤希望: {
    label: "出",
    cellClass: "bg-blue-100",
    textClass: "text-blue-700 font-bold",
    title: "出勤希望 — クリックで「通常公休」へ",
  },
  通常公休: {
    label: "公",
    cellClass: "bg-gray-200",
    textClass: "text-gray-600 font-bold",
    title: "通常公休 — クリックで「なし」へ",
  },
};

type Props = {
  employee: Employee;
  year: number;
  month: number;
  day: number;
  dow: number;
  isEvenRow: boolean;
  extraClass?: string;
};

/**
 * RequestCell — 希望入力テーブルの1セル
 *
 * 責務:
 *   - RequestContext から希望種別を取得して表示
 *   - クリックで次の希望状態にサイクル
 *   - ScheduleContext とは完全に独立（勤務割当を読まない・書かない）
 *
 * 自動作成ロジックへの橋渡し:
 *   - 希望休  → 自動作成時にその日を割り当て禁止にする
 *   - 出勤希望 → 自動作成時に優先配置の候補にする
 *   - 通常公休 → 公休日として扱う
 */
export default function RequestCell({
  employee,
  year,
  month,
  day,
  dow,
  isEvenRow,
  extraClass = "",
}: Props) {
  const { getRequest, setRequest } = useRequest();
  const current = getRequest(employee.id, year, month, day);

  function handleClick(e: React.MouseEvent) {
    e.stopPropagation();
    const idx = CYCLE.indexOf(current);
    const next = CYCLE[(idx + 1) % CYCLE.length];
    setRequest(employee.id, year, month, day, next);
  }

  const style = current ? REQUEST_STYLE[current] : null;

  // セル背景: 希望種別があればそちら優先、なければ曜日/行縞
  const baseBg = current ? style!.cellClass : getDayCellBgClass(dow, isEvenRow);
  const hoverTitle = current
    ? style!.title
    : "クリックで「希望休」を入力";

  return (
    <td
      onClick={handleClick}
      title={hoverTitle}
      className={`border border-gray-200 text-center cursor-pointer select-none
                  w-8 min-w-[2rem] h-8
                  hover:brightness-90 transition-colors
                  ${baseBg}
                  ${extraClass}`}
    >
      {style && (
        <span className={`text-xs leading-none ${style.textClass}`}>
          {style.label}
        </span>
      )}
    </td>
  );
}
