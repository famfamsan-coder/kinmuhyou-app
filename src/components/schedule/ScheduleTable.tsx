"use client";

import SectionCard from "@/components/ui/SectionCard";
import { useYearMonth } from "@/context/YearMonthContext";
import { useSchedule } from "@/context/ScheduleContext";
import { INITIAL_EMPLOYEES } from "@/data/employees";
import { SHIFT_TYPE_MAP } from "@/data/shiftTypes";
import { getDaysArray, getDayOfWeek, WEEKDAY_LABELS } from "@/lib/dateUtils";
import { getDayHeaderClass, getDowTextClass, getNameCellBgClass } from "@/lib/tableStyles";
import ShiftCell from "@/components/schedule/ShiftCell";

/**
 * 勤務表エリア（メインテーブル）
 *
 * 責務:
 *   - ヘッダー行（日付・曜日）の描画
 *   - 職員行の描画（sticky 名前列 + ShiftCell × 日数 + 合計列）
 *   - 月切り替え時の列数変更
 *   - 職員別合計（出勤日数）の集計・表示
 *
 * セルの編集ロジックは ShiftCell に委譲
 * 割り当てデータは ScheduleContext から取得
 */
export default function ScheduleTable() {
  const { yearMonth } = useYearMonth();
  const { year, month } = yearMonth;
  const days = getDaysArray(year, month);
  const { getShift } = useSchedule();

  /** 職員の当月出勤日数を計算 */
  function calcWorkDays(empId: string): number {
    return days.reduce((count, d) => {
      const shiftId = getShift(empId, year, month, d);
      const shift = SHIFT_TYPE_MAP[shiftId];
      return count + (shift?.isWorkDay ? 1 : 0);
    }, 0);
  }

  // タイトルバーの右側に操作ヒントを表示
  const titleHint = (
    <span className="text-xs text-gray-400 font-normal">
      セルをクリックしてシフトを入力
    </span>
  );

  return (
    <SectionCard title="勤務表" titleRight={titleHint} className="border-l-[3px] border-l-blue-500">
      <div className="overflow-x-auto">
        <table
          className="border-collapse text-xs"
          style={{ minWidth: `${96 + days.length * 32 + 48}px` }}
        >
          {/* ── ヘッダー ── */}
          <thead>
            <tr className="sticky top-0 z-20">
              {/* 左上コーナー（sticky left + sticky top） */}
              <th
                className="sticky left-0 z-30 bg-blue-800 border border-blue-700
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
                    className={`border border-blue-700 px-0.5 py-1 text-center
                                text-white w-8 min-w-[2rem]
                                ${getDayHeaderClass(dow)}`}
                  >
                    <div className="font-bold leading-tight">{d}</div>
                    <div className={`leading-tight ${getDowTextClass(dow)}`}>
                      {WEEKDAY_LABELS[dow]}
                    </div>
                  </th>
                );
              })}

              {/* 合計列ヘッダー */}
              <th
                className="sticky right-0 z-20 bg-blue-800 border border-blue-700
                           px-2 py-1 text-center text-white w-10 min-w-[2.5rem]"
              >
                出勤
              </th>
            </tr>
          </thead>

          {/* ── ボディ ── */}
          <tbody>
            {INITIAL_EMPLOYEES.map((emp, ri) => {
              const isEven = ri % 2 === 0;
              const isPartTimeFirst =
                emp.employeeType === "partTime" &&
                (ri === 0 || INITIAL_EMPLOYEES[ri - 1].employeeType !== "partTime");
              const topBorderClass = isPartTimeFirst
                ? "border-t-2 border-t-blue-300"
                : "";
              const workDays = calcWorkDays(emp.id);

              return (
                <tr key={emp.id} className={isEven ? "bg-white" : "bg-gray-50"}>
                  {/* 職員名セル（sticky left） */}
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
                    {emp.isDietitian && (
                      <span className="ml-1 text-teal-600 font-normal">管</span>
                    )}
                  </td>

                  {/* 日付セル群 — ShiftCell に委譲 */}
                  {days.map((d) => {
                    const dow = getDayOfWeek(year, month, d);
                    return (
                      <ShiftCell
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

                  {/* 出勤日数合計（リアルタイム集計） */}
                  <td
                    className={`sticky right-0 z-10 border-l border-gray-300
                                px-1 py-1.5 text-center font-mono
                                ${getNameCellBgClass(isEven)}
                                ${workDays > 0 ? "text-gray-700 font-semibold" : "text-gray-300"}`}
                  >
                    {workDays > 0 ? workDays : "—"}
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
