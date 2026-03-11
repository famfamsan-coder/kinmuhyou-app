"use client";

/**
 * 印刷ボタン
 * window.print() を呼び出してブラウザの印刷ダイアログを開く
 * @media print と globals.css の印刷用スタイルが自動的に適用される
 */
export default function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="text-xs px-3 py-1 bg-white border border-gray-300 rounded
                 hover:bg-gray-50 active:bg-gray-100 text-gray-700
                 transition-colors"
    >
      🖨 印刷
    </button>
  );
}
