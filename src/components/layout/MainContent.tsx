import PrintToolbar from "@/components/schedule/PrintToolbar";
import PrintHeader from "@/components/schedule/PrintHeader";
import RequestInput from "@/components/schedule/RequestInput";
import RestSettings from "@/components/schedule/RestSettings";
import ScheduleTable from "@/components/schedule/ScheduleTable";
import DailyTotals from "@/components/schedule/DailyTotals";
import StaffTotals from "@/components/schedule/StaffTotals";
import Warnings from "@/components/schedule/Warnings";

/**
 * メインコンテンツエリア
 * 横長の表を中心に縦積みで各セクションを配置する
 *
 * 印刷時の表示制御:
 *   PrintHeader  → 画面: 非表示 / 印刷: 表示（タイトル・年月）
 *   PrintToolbar → 画面: 表示  / 印刷: 非表示（print:hidden を内包）
 *   RequestInput → 画面: 表示  / 印刷: 非表示（print:hidden でラップ）
 *   ScheduleTable → 画面: 表示 / 印刷: 表示（唯一の印刷対象）
 *   DailyTotals  → 画面: 表示  / 印刷: 非表示（print:hidden でラップ）
 *   StaffTotals  → 画面: 表示  / 印刷: 非表示（print:hidden でラップ）
 *   Warnings     → 画面: 表示  / 印刷: 非表示（print:hidden でラップ）
 */
export default function MainContent() {
  return (
    <main className="flex-1 min-w-0 flex flex-col gap-3 overflow-y-auto">
      {/* ツールバー（印刷時は print:hidden で自動非表示） */}
      <PrintToolbar />

      {/* 印刷専用ヘッダー（画面では非表示、印刷時にタイトル・年月を表示） */}
      <PrintHeader />

      {/* 希望入力（印刷不要） */}
      <div className="print:hidden">
        <RequestInput />
      </div>

      {/* 公休数設定（印刷不要） */}
      <div className="print:hidden">
        <RestSettings />
      </div>

      {/* 勤務表本体（印刷対象） */}
      <ScheduleTable />

      {/* 以下は印刷不要セクション */}
      <div className="print:hidden">
        <DailyTotals />
      </div>
      <div className="print:hidden">
        <StaffTotals />
      </div>
      <div className="print:hidden">
        <Warnings />
      </div>
    </main>
  );
}
