import { ReactNode } from "react";

type Props = {
  title: string;
  children: ReactNode;
  className?: string;
  /** 横スクロールを許可する（大きな表向け） */
  scrollable?: boolean;
  /**
   * タイトルバーの右端に配置するコンテンツ
   * バッジ・カウンター・ヘルプテキストなどを渡す
   */
  titleRight?: ReactNode;
};

/**
 * 各セクションを囲む汎用カード
 * タイトルバーに titleRight スロットを追加し、
 * 警告カウント・ヒントテキストなどをタイトル行内に収められるようにした
 */
export default function SectionCard({
  title,
  children,
  className = "",
  scrollable = false,
  titleRight,
}: Props) {
  return (
    <section className={`bg-white border border-gray-200 rounded-md shadow-sm ${className}`}>
      <div className="px-3 py-2 border-b border-gray-200 bg-gray-50 rounded-t-md flex items-center justify-between gap-2 min-h-[2rem]">
        <h2 className="text-xs font-semibold text-gray-600 tracking-wide uppercase">
          {title}
        </h2>
        {titleRight && (
          <div className="flex items-center gap-2 flex-shrink-0">
            {titleRight}
          </div>
        )}
      </div>
      <div className={`p-3 ${scrollable ? "overflow-x-auto" : ""}`}>
        {children}
      </div>
    </section>
  );
}
