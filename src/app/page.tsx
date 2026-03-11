import AppHeader from "@/components/layout/AppHeader";
import Sidebar from "@/components/layout/Sidebar";
import MainContent from "@/components/layout/MainContent";
import { YearMonthProvider } from "@/context/YearMonthContext";
import { ScheduleProvider } from "@/context/ScheduleContext";
import { RequestProvider } from "@/context/RequestContext";
import { RestSettingsProvider } from "@/context/RestSettingsContext";
import PersistenceLoader from "@/components/app/PersistenceLoader";

/**
 * アプリのルートページ
 *
 * レイアウト構成:
 *   ┌─────────────────────────────────────┐
 *   │ AppHeader（固定高さ h-12）           │
 *   ├───────────┬─────────────────────────┤
 *   │  Sidebar  │  MainContent            │
 *   │  (w-56)   │  (flex-1, スクロール可) │
 *   └───────────┴─────────────────────────┘
 *
 * YearMonthProvider: Sidebar・MainContent の両方が年月状態を共有するため
 * AppHeader より下の領域をまるごと囲む
 */
export default function Home() {
  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <AppHeader />
      <YearMonthProvider>
        <ScheduleProvider>
          <RequestProvider>
            <RestSettingsProvider>
              {/* 全 Context の内側に配置: YearMonth・Schedule・Request・RestSettings すべてに依存するため */}
              <PersistenceLoader />
              <div className="flex flex-1 min-h-0 gap-3 p-3 overflow-hidden">
                <Sidebar />
                <MainContent />
              </div>
            </RestSettingsProvider>
          </RequestProvider>
        </ScheduleProvider>
      </YearMonthProvider>
    </div>
  );
}
