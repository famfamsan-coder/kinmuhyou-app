"use client";

import SectionCard from "@/components/ui/SectionCard";
import { useAggregation } from "@/hooks/useAggregation";
import { useRestSettings } from "@/context/RestSettingsContext";
import { useYearMonth } from "@/context/YearMonthContext";
import { INITIAL_EMPLOYEES } from "@/data/employees";

/**
 * 数値セルの表示
 * 0 はグレーのダッシュ、それ以外は値を色付きで返す
 */
function Cell({
  value,
  colorClass = "text-gray-700",
  bold = false,
}: {
  value: number;
  colorClass?: string;
  bold?: boolean;
}) {
  if (value === 0) {
    return <span className="text-gray-300">—</span>;
  }
  return (
    <span className={`${colorClass} ${bold ? "font-bold" : ""}`}>{value}</span>
  );
}

/**
 * 職員別集計エリア
 *
 * 列構成:
 *   早番 / 日勤 / 遅番 / 出勤計 / 目標公休 / 公休（実） / 有給 / 連勤MAX / W1 / W2 / W3 / W4 / W5(28日超の月)
 *
 * 管理栄養士: 全集計を表示するが、日別集計の稼働力からは除外されている旨を注記
 * パート: 通常表示（出勤回数を実数でカウント）
 *
 * 目標公休: RestSettingsContext から取得（月ごと・職員ごとに変更可能）
 * 連勤MAX: 月内の最大連続勤務日数（6以上で赤表示）
 */
export default function StaffTotals() {
  const { employeeAggregates, weekCount } = useAggregation();
  const { getRestTarget } = useRestSettings();
  const { yearMonth } = useYearMonth();
  const { year, month } = yearMonth;

  // 週ヘッダーラベル
  const weekLabels = Array.from({ length: weekCount }, (_, i) => `W${i + 1}`);

  return (
    <SectionCard title="職員別集計" className="border-l-[3px] border-l-teal-500">
      <div className="overflow-x-auto">
        <table className="border-collapse text-xs">
          <thead>
            <tr className="bg-blue-800 text-white">
              <th
                className="sticky left-0 z-20 bg-blue-800 border border-blue-700
                           px-2 py-1 text-left whitespace-nowrap w-20 min-w-[5rem]"
              >
                職員名
              </th>
              <th className="border border-blue-700 px-2 py-1 text-center text-orange-200 min-w-[2.5rem]">
                早番
              </th>
              <th className="border border-blue-700 px-2 py-1 text-center text-blue-200 min-w-[2.5rem]">
                日勤
              </th>
              <th className="border border-blue-700 px-2 py-1 text-center text-purple-200 min-w-[2.5rem]">
                遅番
              </th>
              <th className="border border-blue-700 px-2 py-1 text-center min-w-[3rem] border-l-2 border-l-blue-400">
                出勤計
              </th>
              {/* 公休 目標・実績・差分 */}
              <th className="border border-blue-700 px-2 py-1 text-center text-gray-300 min-w-[2.5rem] border-l-2 border-l-blue-400">
                目標
              </th>
              <th className="border border-blue-700 px-2 py-1 text-center min-w-[2.5rem]">
                公休
              </th>
              <th className="border border-blue-700 px-2 py-1 text-center text-blue-200 min-w-[2.5rem]">
                差分
              </th>
              <th className="border border-blue-700 px-2 py-1 text-center text-emerald-300 min-w-[2.5rem]">
                有給
              </th>
              {/* 前半・後半 */}
              <th className="border border-blue-700 px-2 py-1 text-center text-cyan-200 min-w-[2.5rem] border-l-2 border-l-blue-400">
                前半
              </th>
              <th className="border border-blue-700 px-2 py-1 text-center text-cyan-200 min-w-[2.5rem]">
                後半
              </th>
              <th className="border border-blue-700 px-2 py-1 text-center text-cyan-300 min-w-[2.5rem]">
                前後差
              </th>
              {/* 連続勤務 */}
              <th className="border border-blue-700 px-2 py-1 text-center text-red-200 min-w-[3rem] border-l-2 border-l-blue-400">
                連勤
              </th>
              {/* 週別出勤日数 */}
              {weekLabels.map((label) => (
                <th
                  key={label}
                  className="border border-blue-700 px-2 py-1 text-center text-blue-300 min-w-[2.5rem] border-l border-l-blue-500"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {INITIAL_EMPLOYEES.map((emp, ri) => {
              const isEven = ri % 2 === 0;
              const agg = employeeAggregates[ri];
              const isPartTimeFirst =
                emp.employeeType === "partTime" &&
                (ri === 0 || INITIAL_EMPLOYEES[ri - 1].employeeType !== "partTime");

              const rowBg = isEven ? "bg-white" : "bg-gray-50";
              const restTarget = getRestTarget(emp.id, year, month);
              const restActual = agg?.shiftCounts["公"] ?? 0;
              const maxConsecutive = agg?.maxConsecutiveWork ?? 0;
              const frontHalf = agg?.frontHalfWork ?? 0;
              const backHalf = agg?.backHalfWork ?? 0;
              const halfDiff = backHalf - frontHalf;

              // 公休実績の色: 目標未達なら赤、達成なら緑
              const restActualColor =
                restActual < restTarget
                  ? "text-red-600"
                  : restActual >= restTarget
                  ? "text-green-700"
                  : "text-gray-500";

              return (
                <tr
                  key={emp.id}
                  className={`${rowBg} ${isPartTimeFirst ? "border-t-2 border-t-blue-300" : ""}`}
                >
                  {/* 職員名（sticky left） */}
                  <td
                    className={`sticky left-0 z-10 border-r-2 border-gray-400
                                px-2 py-1.5 font-medium text-gray-700 whitespace-nowrap
                                ${rowBg}`}
                  >
                    {emp.name}
                    {emp.isDietitian && (
                      <span className="ml-1 text-xs text-teal-600 font-normal">管</span>
                    )}
                    {emp.employeeType === "partTime" && (
                      <span className="ml-1 text-xs text-gray-400 font-normal">P</span>
                    )}
                  </td>

                  {/* 早番 */}
                  <td className="border border-gray-200 px-2 py-1.5 text-center">
                    <Cell value={agg?.shiftCounts["早"] ?? 0} colorClass="text-orange-600" />
                  </td>

                  {/* 日勤 */}
                  <td className="border border-gray-200 px-2 py-1.5 text-center">
                    <Cell value={agg?.shiftCounts["日"] ?? 0} colorClass="text-blue-700" />
                  </td>

                  {/* 遅番 */}
                  <td className="border border-gray-200 px-2 py-1.5 text-center">
                    <Cell value={agg?.shiftCounts["遅"] ?? 0} colorClass="text-purple-600" />
                  </td>

                  {/* 出勤計（合計行） */}
                  <td className="border border-gray-200 border-l-2 border-l-gray-400 px-2 py-1.5 text-center">
                    <Cell
                      value={agg?.workTotal ?? 0}
                      colorClass="text-gray-800"
                      bold
                    />
                  </td>

                  {/* 目標公休 */}
                  <td className="border border-gray-200 border-l-2 border-l-gray-300 px-2 py-1.5 text-center">
                    <span className="text-gray-400">{restTarget}</span>
                  </td>

                  {/* 公休（実績）: 目標と比較して色付け */}
                  <td className="border border-gray-200 px-2 py-1.5 text-center">
                    {restActual === 0 ? (
                      <span className="text-gray-300">—</span>
                    ) : (
                      <span className={restActualColor}>{restActual}</span>
                    )}
                  </td>

                  {/* 差分（実績 - 目標） */}
                  <td className="border border-gray-200 px-2 py-1.5 text-center">
                    {restActual === 0 ? (
                      <span className="text-gray-300">—</span>
                    ) : restActual === restTarget ? (
                      <span className="text-green-600 font-semibold">✓</span>
                    ) : restActual < restTarget ? (
                      <span className="text-red-600 font-bold">
                        -{restTarget - restActual}
                      </span>
                    ) : (
                      <span className="text-amber-600 font-semibold">
                        +{restActual - restTarget}
                      </span>
                    )}
                  </td>

                  {/* 有給 */}
                  <td className="border border-gray-200 px-2 py-1.5 text-center">
                    <Cell value={agg?.paidLeaveTotal ?? 0} colorClass="text-emerald-600" />
                  </td>

                  {/* 前半 */}
                  <td className="border border-gray-200 border-l-2 border-l-gray-300 px-2 py-1.5 text-center">
                    <Cell value={frontHalf} colorClass="text-cyan-700" />
                  </td>

                  {/* 後半 */}
                  <td className="border border-gray-200 px-2 py-1.5 text-center">
                    <Cell value={backHalf} colorClass="text-cyan-700" />
                  </td>

                  {/* 前後差（後半 - 前半）: 偏りの大きさを確認 */}
                  <td className="border border-gray-200 px-2 py-1.5 text-center">
                    {frontHalf === 0 && backHalf === 0 ? (
                      <span className="text-gray-300">—</span>
                    ) : halfDiff === 0 ? (
                      <span className="text-green-600 font-semibold">±0</span>
                    ) : halfDiff > 3 ? (
                      <span className="text-amber-600 font-semibold">+{halfDiff}</span>
                    ) : halfDiff < -3 ? (
                      <span className="text-amber-600 font-semibold">{halfDiff}</span>
                    ) : (
                      <span className="text-gray-500">
                        {halfDiff > 0 ? `+${halfDiff}` : String(halfDiff)}
                      </span>
                    )}
                  </td>

                  {/* 連勤MAX */}
                  <td className="border border-gray-200 border-l-2 border-l-gray-300 px-2 py-1.5 text-center">
                    <Cell
                      value={maxConsecutive}
                      colorClass={
                        maxConsecutive >= 6
                          ? "text-red-600 font-bold"
                          : maxConsecutive >= 5
                          ? "text-amber-600 font-semibold"
                          : "text-gray-600"
                      }
                    />
                  </td>

                  {/* 週別出勤日数 */}
                  {weekLabels.map((_, wi) => (
                    <td
                      key={wi}
                      className="border border-gray-200 px-2 py-1.5 text-center border-l border-l-gray-300"
                    >
                      <Cell
                        value={agg?.weeklyWork[wi] ?? 0}
                        colorClass="text-gray-600"
                      />
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* 凡例・注釈 */}
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-400">
        <span>管（管理栄養士）は日別集計の稼働力から除外</span>
        <span>差分: <span className="text-green-600 font-semibold">✓</span>=達成　<span className="text-red-600 font-bold">-N</span>=不足　<span className="text-amber-600 font-semibold">+N</span>=超過</span>
        <span><span className="text-red-500">連勤赤</span>=6日以上</span>
        <span>前後差: 後半勤務数－前半勤務数（<span className="text-amber-600 font-semibold">±4以上</span>は偏り注意）</span>
      </div>
    </SectionCard>
  );
}
