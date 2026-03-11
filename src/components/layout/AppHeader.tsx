/**
 * アプリ共通ヘッダー
 * 施設名・アプリ名を表示する固定バー
 * 将来: ユーザー情報・保存状態インジケーターを追加予定
 */
export default function AppHeader() {
  return (
    <header className="h-11 bg-blue-900 text-white flex items-center px-4 gap-3 shadow-md flex-shrink-0 select-none">
      {/* アプリ名 */}
      <div className="flex items-center gap-2">
        <span className="text-base font-bold tracking-wide">厨房勤務表</span>
        <span className="hidden sm:block text-blue-300 text-xs border-l border-blue-700 pl-3">
          特別養護老人ホーム向け勤務管理
        </span>
      </div>

      {/* 右端: バージョン */}
      <div className="ml-auto flex items-center gap-3 text-blue-400 text-xs">
        <span>v0.1</span>
      </div>
    </header>
  );
}
