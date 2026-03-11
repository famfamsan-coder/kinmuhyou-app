"use client";

import SectionCard from "@/components/ui/SectionCard";
import { useYearMonth } from "@/context/YearMonthContext";
import { useRequest } from "@/context/RequestContext";
import { INITIAL_EMPLOYEES } from "@/data/employees";
import { getDaysArray, getDayOfWeek, WEEKDAY_LABELS } from "@/lib/dateUtils";
import {
  getRequestHeaderClass,
  getDowTextClass,
  getNameCellBgClass,
} from "@/lib/tableStyles";
import RequestCell from "@/components/schedule/RequestCell";
import type { RequestKind } from "@/types";

/**
 * 希望入力エリア
 *
 * 操作方法: セルをクリックするたびに希望種別がサイクルする
 *   なし → 休（希望休）→ 出（出勤希望）→ 公（通常公休）→ なし
 *
 * 右端の集計列:
 *   希:N / 出:N を表示（自動作成前の確認用）
 */
export default function RequestInput() {
  const { yearMonth } = useYearMonth();
  const { year, month } = yearMonth;
  const days = getDaysArray(year, month);
  const { getMonthRequests } = useRequest();

  /** 職員の当月希望を種別ごとにカウント */
  function countRequests(
    empId: string
  ): Partial<Record<RequestKind, number>> {
    const reqs = getMonthRequests(empId, year, month);
    const counts: Partial<Record<RequestKind, number>> = {};
    for (const r of reqs) {
      counts[r.kind] = (counts[r.kind] ?? 0) + 1;
    }
    return counts;
  }

  return (
    <SectionCard
      title="希望入力"
      className="border-l-[3px] border-l-slate-400"
      titleRight={
        <span className="text-xs text-gray-400 font-normal">
          クリックで順番に切り替え・もう一度でクリア
        </span>
      }
    >
      {/* 凡例 */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-2 text-xs text-gray-500">
        <span className="px-1.5 py-0.5 bg-red-100 text-red-700 rounded font-bold">休</span>
        <span className="text-gray-400">希望休</span>
        <span className="px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded font-bold">出</span>
        <span className="text-gray-400">出勤希望</span>
        <span className="px-1.5 py-0.5 bg-gray-200 text-gray-600 rounded font-bold">公</span>
        <span className="text-gray-400">通常公休</span>
      </div>

      <div className="overflow-x-auto">
        <table
          className="border-collapse text-xs"
          style={{ minWidth: `${96 + days.length * 32 + 64}px` }}
        >
          <thead>
            <tr className="sticky top-0 z-20">
              <th
                className="sticky left-0 z-30 bg-slate-600 border border-slate-500
                           px-2 py-1 text-left text-white whitespace-nowrap
                           w-20 min-w-[5rem]"
              >
                職員名
              </th>
              {days.map((d) => {
                const dow = getDayOfWeek(year, month, d);
                return (
                  <th
                    key={d}
                    className={`border border-slate-500 px-0.5 py-1 text-center
                                text-white w-8 min-w-[2rem]
                                ${getRequestHeaderClass(dow)}`}
                  >
                    <div className="font-bold leading-tight">{d}</div>
                    <div className={`leading-tight ${getDowTextClass(dow)}`}>
                      {WEEKDAY_LABELS[dow]}
                    </div>
                  </th>
                );
              })}
              {/* 集計列 */}
              <th
                className="sticky right-0 z-20 bg-slate-600 border border-slate-500
                           px-2 py-1 text-center text-white min-w-[4rem]"
              >
                集計
              </th>
            </tr>
          </thead>
          <tbody>
            {INITIAL_EMPLOYEES.map((emp, ri) => {
              const isEven = ri % 2 === 0;
              const isPartTimeFirst =
                emp.employeeType === "partTime" &&
                (ri === 0 || INITIAL_EMPLOYEES[ri - 1].employeeType !== "partTime");
              const topBorderClass = isPartTimeFirst
                ? "border-t-2 border-t-blue-300"
                : "";
              const counts = countRequests(emp.id);

              return (
                <tr key={emp.id} className={isEven ? "bg-white" : "bg-gray-50"}>
                  {/* 職員名 */}
                  <td
                    className={`sticky left-0 z-10 border-r-2 border-gray-400
                                px-2 py-1.5 font-medium text-gray-700 whitespace-nowrap
                                ${getNameCellBgClass(isEven)}
                                ${isPartTimeFirst
                                  ? "border-t-2 border-t-blue-300"
                                  : "border-t border-t-gray-200"
                                }`}
                  >
                    {emp.name}
                  </td>

                  {/* 希望セル群 */}
                  {days.map((d) => {
                    const dow = getDayOfWeek(year, month, d);
                    return (
                      <RequestCell
                        key={d}
                        employee={emp}
                        year={year}
                        month={month}
                        day={d}
                        dow={dow}
                        isEvenRow={isEven}
                        extraClass={topBorderClass}
                      />
                    );
                  })}

                  {/* 集計（希:N / 出:N） */}
                  <td
                    className={`sticky right-0 z-10 border-l border-gray-300
                                px-1 py-1.5 text-center whitespace-nowrap
                                ${getNameCellBgClass(isEven)}`}
                  >
                    <div className="flex flex-col items-center gap-0.5">
                      {(counts.希望休 ?? 0) > 0 && (
                        <span className="text-red-600 font-bold">
                          休{counts.希望休}
                        </span>
                      )}
                      {(counts.出勤希望 ?? 0) > 0 && (
                        <span className="text-blue-600 font-bold">
                          出{counts.出勤希望}
                        </span>
                      )}
                      {(counts.通常公休 ?? 0) > 0 && (
                        <span className="text-gray-500">
                          公{counts.通常公休}
                        </span>
                      )}
                      {Object.keys(counts).length === 0 && (
                        <span className="text-gray-300">—</span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </SectionCard>
  );
}
