import MonthSelector from "@/components/schedule/MonthSelector";
import MonthSettings from "@/components/schedule/MonthSettings";

/**
 * 左サイドバー
 * 月選択・月次設定など操作系UIを集約する
 * 将来: 職員マスタ編集リンク・シフトパターン設定なども追加予定
 */
export default function Sidebar() {
  return (
    <aside className="w-56 flex-shrink-0 flex flex-col gap-3 overflow-y-auto">
      <MonthSelector />
      <MonthSettings />
    </aside>
  );
}
