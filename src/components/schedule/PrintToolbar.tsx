import AutoScheduleButton from "@/components/schedule/AutoScheduleButton";
import SaveButton from "@/components/schedule/SaveButton";
import PrintButton from "@/components/schedule/PrintButton";

/**
 * 操作ツールバー
 *
 * ボタン階層:
 *   [主操作グループ] ⚡ 自動作成（青・最重要） / 💾 保存
 *   [区切り]
 *   [出力グループ]  🖨 印刷 / 📄 PDF（未実装） / 📊 Excel（未実装）
 *
 * print:hidden により印刷時はバー自体が非表示になる
 */
export default function PrintToolbar() {
  return (
    <div className="flex items-center gap-1.5 px-3 py-2 bg-white border border-gray-200 rounded-md shadow-sm print:hidden">

      {/* ── 主操作グループ ── */}
      <span className="text-xs text-gray-400 mr-1 select-none">操作</span>

      {/* 自動作成: 最重要アクション（青塗りで目立たせる） */}
      <AutoScheduleButton />

      {/* 保存: 次に重要なアクション */}
      <SaveButton />

      {/* ── セパレーター ── */}
      <div className="w-px h-5 bg-gray-200 mx-2" aria-hidden="true" />

      {/* ── 出力グループ ── */}
      <span className="text-xs text-gray-400 mr-1 select-none">出力</span>

      {/* 印刷: 有効なボタン */}
      <PrintButton />

      {/* PDF / Excel: 将来実装（薄く表示） */}
      <button
        className="text-xs px-2.5 py-1 bg-gray-50 border border-gray-200 rounded
                   text-gray-400 cursor-not-allowed select-none"
        disabled
        title="将来実装予定"
      >
        PDF
      </button>
      <button
        className="text-xs px-2.5 py-1 bg-gray-50 border border-gray-200 rounded
                   text-gray-400 cursor-not-allowed select-none"
        disabled
        title="将来実装予定"
      >
        Excel
      </button>
    </div>
  );
}
