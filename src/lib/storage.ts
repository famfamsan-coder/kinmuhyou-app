/**
 * ストレージ抽象化レイヤー
 *
 * 現状: localStorage を使用（ブラウザのみ）
 * 将来: Supabase 等のバックエンドに切り替える際は
 *       このファイルの実装を差し替えるだけで対応できる設計にする
 *
 * 使い方:
 *   import { storage } from "@/lib/storage"
 *   await storage.get<MyType>("key")
 *   await storage.set("key", value)
 */

export type StorageDriver = {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T): Promise<void>;
  remove(key: string): Promise<void>;
};

/** localStorage ドライバー（開発フェーズ用） */
const localStorageDriver: StorageDriver = {
  async get<T>(key: string): Promise<T | null> {
    if (typeof window === "undefined") return null;
    const raw = localStorage.getItem(key);
    if (raw === null) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  },

  async set<T>(key: string, value: T): Promise<void> {
    if (typeof window === "undefined") return;
    localStorage.setItem(key, JSON.stringify(value));
  },

  async remove(key: string): Promise<void> {
    if (typeof window === "undefined") return;
    localStorage.removeItem(key);
  },
};

/**
 * 将来: Supabase ドライバーをここに追加して切り替える
 *
 * const supabaseDriver: StorageDriver = { ... }
 */

/** アクティブなドライバー — ここを変えるだけで切り替え可能 */
export const storage: StorageDriver = localStorageDriver;

/** ストレージキー定数 — アプリ全体で統一して使う */
export const STORAGE_KEYS = {
  /** 職員マスタ（Employee[]） */
  employees: "kinmu:employees",
  /** 勤務区分定義（ShiftType[]） — カスタム設定がある場合のみ保存 */
  shiftTypes: "kinmu:shiftTypes",
  /** 月次希望入力（ShiftRequest[]） */
  requests: (year: number, month: number) => `kinmu:requests:${year}-${month}`,
  /** 月次勤務表（MonthlySchedule） */
  schedule: (year: number, month: number) => `kinmu:schedule:${year}-${month}`,
  /** 月次設定（MonthlyScheduleSettings） */
  monthSettings: (year: number, month: number) => `kinmu:settings:${year}-${month}`,
  /** 職員別目標公休日数（Record<empId:year-month, number>） */
  restSettings: (year: number, month: number) => `kinmu:restSettings:${year}-${month}`,
} as const;
