"use client";

import { useEffect, useRef } from "react";
import { useYearMonth } from "@/context/YearMonthContext";
import { useSchedule } from "@/context/ScheduleContext";
import { useRequest } from "@/context/RequestContext";
import { useRestSettings } from "@/context/RestSettingsContext";
import {
  loadLastYearMonth,
  saveLastYearMonth,
  loadMonthSchedule,
  loadMonthRequests,
  loadRestSettings,
} from "@/lib/repository";
import { buildFixedShiftAssignments } from "@/lib/fixedShifts";

/**
 * 永続化ローダー（UI なし・透明コンポーネント）
 *
 * [責務]
 *   1. 初回マウント時: 最後に開いた年月を復元し setYearMonth を呼ぶ
 *   2. 月が切り替わるたびに: そのの月のデータを localStorage から読み込んで Context に反映する
 *   3. 月切り替え時に: 最後に表示した年月を保存する（次回起動時の復元に使用）
 *
 * [固定勤務の適用]
 *   - 月ロード時に buildFixedShiftAssignments で固定シフトを生成
 *   - 保存済みデータと固定シフトをマージ: { ...固定シフト, ...保存データ }
 *   - 保存データが優先（空欄 "" も手動入力として扱う）
 *   - 初回（未保存）の月: 固定シフトのみが適用される
 *
 * [自動ロードのみ・手動保存]
 *   - ロードは自動（月切り替え・起動時）
 *   - 保存は SaveButton から手動で実行する（誤操作防止）
 *   - 同じ月に再度切り替えた場合はロードを省略（loadedMonths ref で管理）
 */
export default function PersistenceLoader() {
  const { yearMonth, setYearMonth } = useYearMonth();
  const { year, month } = yearMonth;
  const { bulkSetShift } = useSchedule();
  const { bulkLoadRequests } = useRequest();
  const { bulkLoadRestSettings } = useRestSettings();

  // どの月のデータをロード済みか（マウント後はリセットされない）
  const loadedMonths = useRef<Set<string>>(new Set());

  // ── Effect 1: 初回マウント時に最後の年月を復元 ──
  useEffect(() => {
    loadLastYearMonth().then((stored) => {
      if (!stored) return;
      // 今日の月と異なる場合だけ上書き（同月なら不要な再レンダリングを避ける）
      if (stored.year !== year || stored.month !== month) {
        setYearMonth(stored);
      }
    });
    // 意図的に year/month/setYearMonth を deps から除外:
    // このeffectは「起動時1回だけ」実行したい
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Effect 2: 月が変わるたびにその月のデータをロード ──
  useEffect(() => {
    const key = `${year}-${month}`;

    // 既にロード済みの月はスキップ
    if (loadedMonths.current.has(key)) return;
    loadedMonths.current.add(key);

    // 最後に表示した年月を保存（次回起動時の復元用）
    void saveLastYearMonth({ year, month });

    // 勤務割当・希望情報・公休設定を並行ロード
    Promise.all([
      loadMonthSchedule(year, month),
      loadMonthRequests(year, month),
      loadRestSettings(year, month),
    ]).then(([savedSchedule, requestData, restData]) => {
      // 固定勤務デフォルトを生成し、保存済みデータで上書き
      // 優先順位: 保存済みデータ > 固定勤務デフォルト
      const fixedShifts = buildFixedShiftAssignments(year, month);
      const mergedSchedule = { ...fixedShifts, ...savedSchedule };

      // データがある場合のみ Context にマージ
      if (Object.keys(mergedSchedule).length > 0) {
        bulkSetShift(mergedSchedule);
      }
      if (Object.keys(requestData).length > 0) {
        bulkLoadRequests(requestData);
      }
      if (Object.keys(restData).length > 0) {
        bulkLoadRestSettings(restData);
      }
    });
    // bulkSetShift / bulkLoadRequests / bulkLoadRestSettings は
    // useCallback(fn, []) で安定参照なので deps に含めても無限ループは発生しない
  }, [year, month, bulkSetShift, bulkLoadRequests, bulkLoadRestSettings]);

  // UI は一切レンダリングしない
  return null;
}
