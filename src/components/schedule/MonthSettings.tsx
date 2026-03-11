import SectionCard from "@/components/ui/SectionCard";

/**
 * 月次設定エリア
 * 将来: 必要人数/日・シフトパターン定義・祝日設定などを実装予定
 */
export default function MonthSettings() {
  return (
    <SectionCard title="月次設定">
      <div className="flex flex-col gap-2 text-xs text-gray-600">
        <div className="flex justify-between">
          <span>必要人数/日</span>
          <span className="font-mono text-gray-400">—</span>
        </div>
        <div className="flex justify-between">
          <span>シフト種別数</span>
          <span className="font-mono text-gray-400">—</span>
        </div>
        <div className="flex justify-between">
          <span>祝日設定</span>
          <span className="font-mono text-gray-400">—</span>
        </div>
        <div className="mt-1 text-gray-400 text-center">（ダミー表示）</div>
      </div>
    </SectionCard>
  );
}
