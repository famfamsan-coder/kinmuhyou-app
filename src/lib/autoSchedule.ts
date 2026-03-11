/**
 * 勤務表 自動作成アルゴリズム
 *
 * [設計方針]
 *   - 純関数のみ（React / Context 依存なし）
 *   - 完璧な最適化より「壊れにくいたたき台」を優先
 *   - 候補がいない・条件を満たせない場合も落とさずに処理を続ける
 *   - 不足・違反の検出は warningRules に任せる
 *   - 拡張ポイントを [拡張ポイント] コメントで明示
 *
 * [アルゴリズム概要] ─ 1日ごとに以下を順番に実行:
 *   Step1. 管理栄養士を割り当て（現場人数カウントからは除外）
 *   Step2. 遅番を1名割り当て（正職員から）
 *   Step3. 早番を1名割り当て（正職員から / 前日日勤の職員を優先）
 *   Step4. 日勤・午前パートを追加（勤務人数 3人以上になるまで）
 *   Step5. 残り職員を整理（公休残量に応じて 公 or 日 / パート→空欄）
 *
 * [割り当て優先順位] ─ 各ステップの候補者をこの順でソート:
 *   1. 公休残量が少ない職員（設定公休数を消化した職員が先に出勤）
 *   2. 出勤希望のある職員
 *   3. 当週の勤務日数が少ない職員（週5以内バランス）
 *   4. 月間合計勤務日数が少ない職員
 *   5. 職員リストの並び順（安定ソート）
 *
 * [公休数の反映]
 *   - getRestTarget(empId) で職員ごとの目標公休日数を受け取る
 *   - restCounters で実際の公休割当を日をまたいで追跡
 *   - Step5 で公休残量 > 0 なら「公」、0 以下なら「日」（出勤）を割り当てる
 *   - 優先順位1で公休残量の少ない職員を優先して出勤させることで、
 *     公休が偏らず全員が設定日数に近づく
 */

import type { Employee, ShiftSymbol, RequestKind } from "@/types";
import { getDaysInMonth } from "@/lib/dateUtils";
import { getWeekIndex } from "@/lib/aggregation";

// ─────────────────────────────────────────────
// 設定型
// ─────────────────────────────────────────────

export type AutoScheduleConfig = {
  /**
   * 1日の最低稼働力（現在は廃止・0 = 無効）
   * 廃止理由: 稼働力0.5計算が必要人数判定を複雑にしていたため。
   * 現在は minHeadcount（人数ベース）のみで判定する。
   */
  minCapacity: number;
  /**
   * 1日の最低勤務人数（default: 3）
   * 対象: 早/日/遅/午パ/遅パ（管理栄養士・公休・有給・空欄は除く）
   * これが主要な判定基準。
   */
  minHeadcount: number;
  /** 週の絶対上限（これ以上は割り当て対象外・default: 6） */
  hardWeeklyMax: number;
};

export const DEFAULT_AUTO_CONFIG: AutoScheduleConfig = {
  minCapacity: 0,    // 廃止（0 = 無効化）
  minHeadcount: 3,   // 1日3人以上勤務を基準
  hardWeeklyMax: 6,
};

// ─────────────────────────────────────────────
// 内部型
// ─────────────────────────────────────────────

/** 月次累積カウンター（日をまたいで追跡） */
type WorkCounter = {
  /** 月間合計勤務日数 */
  total: number;
  /** 週別勤務日数 [W1, W2, W3, W4, W5] */
  weekly: number[];
};

// ─────────────────────────────────────────────
// ヘルパー関数
// ─────────────────────────────────────────────

/** 稼働力ウェイト: 管理栄養士=0 / パート=0.5 / 正職員=1.0 */
function capacityWeight(emp: Employee): number {
  if (emp.isDietitian) return 0;
  if (emp.employeeType === "partTime") return 0.5;
  return 1.0;
}

/**
 * 通常の割り当て優先度でソートして新しい配列を返す（元配列は変更しない）
 *
 * 優先度1: 公休残量（目標 - 実績）が少ない職員を優先して出勤させる
 *   → 公休を消化した職員が先に出勤 = 全員が設定公休数に近づく
 *
 * [拡張ポイント] 連続勤務日数・有給残日数・スキルなどをここに追加できる
 */
function prioritySort(
  candidates: Employee[],
  preferred: Set<string>,
  counters: Record<string, WorkCounter>,
  restCounters: Record<string, number>,
  getRestTarget: (empId: string) => number,
  weekIdx: number
): Employee[] {
  return [...candidates].sort((a, b) => {
    // 優先度1: 公休残量が少ない職員を先に出勤させる
    const ra = getRestTarget(a.id) - (restCounters[a.id] ?? 0);
    const rb = getRestTarget(b.id) - (restCounters[b.id] ?? 0);
    if (ra !== rb) return ra - rb;

    // 優先度2: 出勤希望のある職員を前に
    const pa = preferred.has(a.id) ? 0 : 1;
    const pb = preferred.has(b.id) ? 0 : 1;
    if (pa !== pb) return pa - pb;

    // 優先度3: 当週の勤務日数が少ない職員を前に（週バランス）
    const wa = counters[a.id].weekly[weekIdx];
    const wb = counters[b.id].weekly[weekIdx];
    if (wa !== wb) return wa - wb;

    // 優先度4: 月間合計が少ない職員を前に（月バランス）
    const ta = counters[a.id].total;
    const tb = counters[b.id].total;
    if (ta !== tb) return ta - tb;

    // 優先度5: 職員リスト順（安定ソート維持）
    return a.order - b.order;
  });
}

/**
 * 早番専用の優先度ソート
 *
 * 優先度1: 早番回数が少ない職員を前に（均等化）
 * 以降: 通常の優先度と同じ
 */
function hayabanPrioritySort(
  candidates: Employee[],
  preferred: Set<string>,
  counters: Record<string, WorkCounter>,
  restCounters: Record<string, number>,
  getRestTarget: (empId: string) => number,
  hayabanCounters: Record<string, number>,
  weekIdx: number
): Employee[] {
  return [...candidates].sort((a, b) => {
    // 優先度1: 早番回数少 → 均等化
    const ha = hayabanCounters[a.id] ?? 0;
    const hb = hayabanCounters[b.id] ?? 0;
    if (ha !== hb) return ha - hb;

    // 優先度2: 公休残量少 → 出勤優先
    const ra = getRestTarget(a.id) - (restCounters[a.id] ?? 0);
    const rb = getRestTarget(b.id) - (restCounters[b.id] ?? 0);
    if (ra !== rb) return ra - rb;

    // 優先度3: 出勤希望
    const pa = preferred.has(a.id) ? 0 : 1;
    const pb = preferred.has(b.id) ? 0 : 1;
    if (pa !== pb) return pa - pb;

    // 優先度4: 週勤務少
    const wa = counters[a.id].weekly[weekIdx];
    const wb = counters[b.id].weekly[weekIdx];
    if (wa !== wb) return wa - wb;

    // 優先度5: 月合計少
    const ta = counters[a.id].total;
    const tb = counters[b.id].total;
    if (ta !== tb) return ta - tb;

    return a.order - b.order;
  });
}

/** 生成途中の result から前日シフトを参照（存在しなければ空文字） */
function prevShift(
  result: Record<string, ShiftSymbol>,
  empId: string,
  year: number,
  month: number,
  day: number
): ShiftSymbol {
  if (day <= 1) return "";
  return result[`${empId}:${year}-${month}-${day - 1}`] ?? "";
}

/**
 * 早番割り当て可能かを判定する（必須制約・唯一の判定関数）
 *
 * 仕様: 早番の前日は必ず「日勤（日）」でなければならない。
 * 前日が 公/有/希/遅/早/管/午パ/遅パ/空欄 の場合はすべて不可。
 *
 * day=1（月初）は前日データを持たないため、早番不可とする。
 * Phase1（生成時）・Phase2（再調整時）の両方でこの関数を使う。
 */
function canAssignEarlyShift(
  result: Record<string, ShiftSymbol>,
  empId: string,
  year: number,
  month: number,
  day: number
): boolean {
  if (day <= 1) return false; // 月初は前日不明 → 早番不可
  const prev = result[`${empId}:${year}-${month}-${day - 1}`] ?? "";
  return prev === "日"; // 前日が「日勤」のみ早番可
}

/** 1人に勤務を割り当て、カウンターと assigned セットを更新する */
function applyAssign(
  emp: Employee,
  shift: ShiftSymbol,
  day: number,
  year: number,
  month: number,
  weekIdx: number,
  result: Record<string, ShiftSymbol>,
  assigned: Set<string>,
  counters: Record<string, WorkCounter>
): void {
  result[`${emp.id}:${year}-${month}-${day}`] = shift;
  assigned.add(emp.id);
  counters[emp.id].total += 1;
  counters[emp.id].weekly[weekIdx] += 1;
}

// ─────────────────────────────────────────────
// 日別ステップ関数
// ─────────────────────────────────────────────

/**
 * Step1: 管理栄養士の割り当て
 *
 * ブロックされていなければ「管」を割り当てる。
 * 現場の稼働力・人数カウントには含めない。
 */
function stepDietitian(
  emp: Employee,
  day: number,
  year: number,
  month: number,
  weekIdx: number,
  blocked: Set<string>,
  result: Record<string, ShiftSymbol>,
  assigned: Set<string>,
  counters: Record<string, WorkCounter>,
  restCounters: Record<string, number>
): void {
  if (blocked.has(emp.id)) {
    // 希望休・通常公休 → 公休で確定（公休カウンターを加算）
    result[`${emp.id}:${year}-${month}-${day}`] = "公";
    restCounters[emp.id] = (restCounters[emp.id] ?? 0) + 1;
  } else {
    applyAssign(emp, "管", day, year, month, weekIdx, result, assigned, counters);
  }
}

/**
 * Step2: 遅番割り当て（正職員から1名）
 *
 * 候補がいない場合は飛ばす。不足は warningRules が検出する。
 *
 * [拡張ポイント] 遅番に入れる職員の追加条件（資格・経験年数など）をここに追加できる
 */
function stepOsoban(
  fieldWorkers: Employee[],
  day: number,
  year: number,
  month: number,
  weekIdx: number,
  blocked: Set<string>,
  preferred: Set<string>,
  assigned: Set<string>,
  result: Record<string, ShiftSymbol>,
  counters: Record<string, WorkCounter>,
  restCounters: Record<string, number>,
  getRestTarget: (empId: string) => number,
  cfg: AutoScheduleConfig
): void {
  const candidates = prioritySort(
    fieldWorkers.filter(
      (e) =>
        !blocked.has(e.id) &&
        !assigned.has(e.id) &&
        counters[e.id].weekly[weekIdx] < cfg.hardWeeklyMax
    ),
    preferred,
    counters,
    restCounters,
    getRestTarget,
    weekIdx
  );
  if (candidates.length === 0) return; // 候補なし → 警告で通知
  applyAssign(candidates[0], "遅", day, year, month, weekIdx, result, assigned, counters);
}

/**
 * Step3: 早番割り当て（正職員から1名）
 *
 * 必須制約: 前日が「日勤（日）」の職員のみが早番に入れる。
 *   canAssignEarlyShift() で判定する。これは緩和しない絶対ルール。
 *   条件を満たす候補がいなければ早番なしで終了し、
 *   warningRules の HAYABAN_REQUIRED が不足を検出する。
 *
 * 平準化: 早番回数が少ない職員を優先する（hayabanPrioritySort）。
 */
function stepHayaban(
  fieldWorkers: Employee[],
  day: number,
  year: number,
  month: number,
  weekIdx: number,
  blocked: Set<string>,
  preferred: Set<string>,
  assigned: Set<string>,
  result: Record<string, ShiftSymbol>,
  counters: Record<string, WorkCounter>,
  restCounters: Record<string, number>,
  getRestTarget: (empId: string) => number,
  hayabanCounters: Record<string, number>,
  cfg: AutoScheduleConfig
): void {
  // 必須制約: 前日が「日」の職員のみ候補（緩和・フォールバックなし）
  const pool = fieldWorkers.filter(
    (e) =>
      !blocked.has(e.id) &&
      !assigned.has(e.id) &&
      counters[e.id].weekly[weekIdx] < cfg.hardWeeklyMax &&
      canAssignEarlyShift(result, e.id, year, month, day)
  );

  // 早番回数優先ソートで候補を並べ替え（均等化）
  const candidates = hayabanPrioritySort(
    pool, preferred, counters, restCounters, getRestTarget, hayabanCounters, weekIdx
  );
  if (candidates.length === 0) return; // 適格候補なし → 警告で通知

  const chosen = candidates[0];
  applyAssign(chosen, "早", day, year, month, weekIdx, result, assigned, counters);
  hayabanCounters[chosen.id] = (hayabanCounters[chosen.id] ?? 0) + 1;
}

/**
 * Step4: 日勤・午前パートの割り当て（稼働力補完）
 *
 * 稼働力と人数が目標を満たすまで追加する。
 * 追加順: 正職員（日勤）→ 不足分をパート（午パ）で補完。
 *
 * [拡張ポイント] 日勤の上限人数（最大2名など）をここで制御できる
 * [拡張ポイント] 遅パート（遅パ）の優先追加もここに追加できる
 */
function stepFillCapacity(
  fieldWorkers: Employee[],
  partTimers: Employee[],
  employees: Employee[],
  day: number,
  year: number,
  month: number,
  weekIdx: number,
  blocked: Set<string>,
  preferred: Set<string>,
  assigned: Set<string>,
  result: Record<string, ShiftSymbol>,
  counters: Record<string, WorkCounter>,
  restCounters: Record<string, number>,
  getRestTarget: (empId: string) => number,
  cfg: AutoScheduleConfig
): void {
  // 現時点の稼働力・人数を計算（管理栄養士は除外）
  let cap = 0;
  let hc = 0;
  for (const empId of assigned) {
    const emp = employees.find((e) => e.id === empId);
    if (!emp || emp.isDietitian) continue;
    cap += capacityWeight(emp);
    hc += 1;
  }

  // 正職員 日勤を追加（稼働力・人数が不足している間）
  const ftCandidates = prioritySort(
    fieldWorkers.filter(
      (e) =>
        !blocked.has(e.id) &&
        !assigned.has(e.id) &&
        counters[e.id].weekly[weekIdx] < cfg.hardWeeklyMax
    ),
    preferred,
    counters,
    restCounters,
    getRestTarget,
    weekIdx
  );
  for (const emp of ftCandidates) {
    if (cap >= cfg.minCapacity && hc >= cfg.minHeadcount) break;
    applyAssign(emp, "日", day, year, month, weekIdx, result, assigned, counters);
    cap += 1.0;
    hc += 1;
  }

  // まだ不足 → パート 午パ を追加
  const ptCandidates = prioritySort(
    partTimers.filter(
      (e) =>
        !blocked.has(e.id) &&
        !assigned.has(e.id) &&
        counters[e.id].weekly[weekIdx] < cfg.hardWeeklyMax
    ),
    preferred,
    counters,
    restCounters,
    getRestTarget,
    weekIdx
  );
  for (const emp of ptCandidates) {
    if (cap >= cfg.minCapacity && hc >= cfg.minHeadcount) break;
    applyAssign(emp, "午パ", day, year, month, weekIdx, result, assigned, counters);
    cap += 0.5;
    hc += 1;
  }
}

/**
 * Step5: 未割り当て職員の整理
 *
 * 正職員（管理栄養士含む）:
 *   - ブロック済み（希望休・通常公休）: 「公」で確定し restCounters を加算
 *   - 公休残量あり（used < target）: 「公」を割り当て restCounters を加算
 *   - 公休残量なし（used >= target）: 「日」を割り当て出勤カウンターを加算
 *
 * 公休は設定日数を絶対に超過しない。
 * 平準化のために公休を増減することは行わない。
 *
 * 公休の分散ルール（月前半・後半の偏り防止）:
 *   公休残量がある場合でも、理想ペース（線形）を先行しているときは出勤させ、
 *   後半まで公休を残す。これにより月後半だけ人数が増える現象を抑制する。
 *   mustRest セーフガード（generateSchedule で計算）が最終保証となる。
 *
 * パートは未割当のまま空欄にする（必要日のみ出勤のため）。
 *
 * [拡張ポイント] パートの月間出勤日数バランス調整をここに追加できる
 */
function stepRemainder(
  employees: Employee[],
  day: number,
  year: number,
  month: number,
  daysInMonth: number,
  weekIdx: number,
  blocked: Set<string>,
  result: Record<string, ShiftSymbol>,
  counters: Record<string, WorkCounter>,
  restCounters: Record<string, number>,
  getRestTarget: (empId: string) => number
): void {
  for (const emp of employees) {
    const key = `${emp.id}:${year}-${month}-${day}`;
    if (result[key] !== undefined) continue; // 既に割り当て済み

    if (blocked.has(emp.id)) {
      // 希望休・通常公休 → 公休で確定（設定値内かどうかに関わらず）
      result[key] = "公";
      restCounters[emp.id] = (restCounters[emp.id] ?? 0) + 1;
    } else if (emp.employeeType === "fullTime") {
      const used = restCounters[emp.id] ?? 0;
      const target = getRestTarget(emp.id);

      if (used >= target) {
        // 公休消化済み → 常に出勤（公休は絶対に増やさない）
        result[key] = "日";
        counters[emp.id].total += 1;
        counters[emp.id].weekly[weekIdx] += 1;
      } else {
        // 公休残量あり → 理想ペースで分散させる
        const restNeeded = target - used;
        const daysAfterToday = daysInMonth - day; // 明日以降の日数
        // 今日までに理想的に消化すべき公休数（線形補間）
        const idealUsedByNow = Math.floor(target * day / daysInMonth);

        if (used <= idealUsedByNow || restNeeded > daysAfterToday) {
          // ペースが遅れている、またはこれ以上先送りできない → 公休
          result[key] = "公";
          restCounters[emp.id] = used + 1;
        } else {
          // ペースが先行している → 今日は出勤し、後半の日に公休を回す
          result[key] = "日";
          counters[emp.id].total += 1;
          counters[emp.id].weekly[weekIdx] += 1;
        }
      }
    }
    // パートで未割り当て → 空欄のまま（result に追加しない）
  }
}

// ─────────────────────────────────────────────
// Phase2: 再調整フェーズ
// ─────────────────────────────────────────────

/**
 * Phase2-A: 早番回数の均等化
 *
 * 月全体の result を見て、早番回数が多い職員の早番を
 * 回数が少ない職員へ「同日内で交換」することで均等化する。
 *
 * 交換条件:
 *   - 交換先の職員がその日に「日」を持っていること
 *   - 交換先の職員の前日シフトが「日」であること（必須制約: canAssignEarlyShift）
 *   - どちらのセルもロック（公/有/管）されていないこと
 *   - 交換によって早番数の差が縮まること（改善のみ採用）
 *
 * @returns 1件以上の交換が行われたとき true（次パスの判断に使用）
 */
function equalizeHayaban(
  result: Record<string, ShiftSymbol>,
  workers: Employee[],
  year: number,
  month: number,
  daysInMonth: number,
  lockedKeys: Set<string>
): boolean {
  let anySwap = false;

  // 現在の早番カウントを集計
  const earlyCounts: Record<string, number> = {};
  for (const w of workers) earlyCounts[w.id] = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    for (const w of workers) {
      if (result[`${w.id}:${year}-${month}-${d}`] === "早") {
        earlyCounts[w.id]++;
      }
    }
  }

  // 各日の早番を確認して、改善できる交換を探す
  for (let day = 1; day <= daysInMonth; day++) {
    // 今日の早番持ちを探す（ロックされていないもの）
    let earlyWorker: Employee | null = null;
    for (const w of workers) {
      const key = `${w.id}:${year}-${month}-${day}`;
      if (result[key] === "早" && !lockedKeys.has(key)) {
        earlyWorker = w;
        break;
      }
    }
    if (!earlyWorker) continue;

    // 早番を受け取れる候補を探す
    // - 今日が「日」であること
    // - セルがロックされていないこと
    // - 前日シフトが「遅」「遅パ」でないこと（インターバル確保）
    // - 現在の早番数が earlyWorker より少ないこと
    let bestCandidate: Employee | null = null;
    for (const w of workers) {
      if (w.id === earlyWorker.id) continue;
      const key = `${w.id}:${year}-${month}-${day}`;
      if (result[key] !== "日") continue;
      if (lockedKeys.has(key)) continue;

      // 必須制約: 早番前日日勤ルール（前日が「日」でなければ交換不可）
      if (!canAssignEarlyShift(result, w.id, year, month, day)) continue;

      // 早番数が earlyWorker より少ない場合のみ改善になる
      if (earlyCounts[w.id] >= earlyCounts[earlyWorker.id]) continue;

      // 候補の中で最も早番数が少ない職員を選ぶ
      if (bestCandidate === null || earlyCounts[w.id] < earlyCounts[bestCandidate.id]) {
        bestCandidate = w;
      }
    }

    if (!bestCandidate) continue;

    // 交換実行（早番 ↔ 日勤）
    result[`${earlyWorker.id}:${year}-${month}-${day}`] = "日";
    result[`${bestCandidate.id}:${year}-${month}-${day}`] = "早";
    earlyCounts[earlyWorker.id]--;
    earlyCounts[bestCandidate.id]++;
    anySwap = true;
  }

  return anySwap;
}

/**
 * Phase2: 月全体の再調整
 *
 * 第1フェーズで生成された勤務表を対象に、
 * 公休・希望休・固定勤務（ロックセル）を変えずに
 * 勤務区分の再配置でバランスを改善する。
 *
 * 現在の調整内容:
 *   - 早番回数の均等化（最大5パス、収束したら早期終了）
 *
 * ロックセル: 公 / 有 / 管 のシフトが入ったセルは変更しない。
 */
function rebalanceSchedule(
  result: Record<string, ShiftSymbol>,
  employees: Employee[],
  year: number,
  month: number,
  daysInMonth: number,
  lockedKeys: Set<string>
): void {
  // 正職員（管理栄養士除く）のみ再調整対象
  const workers = employees.filter(
    (e) => e.employeeType === "fullTime" && !e.isDietitian
  );

  // 早番均等化: 改善がなくなるまで最大5パス繰り返す
  for (let pass = 0; pass < 5; pass++) {
    const improved = equalizeHayaban(result, workers, year, month, daysInMonth, lockedKeys);
    if (!improved) break;
  }
}

// ─────────────────────────────────────────────
// メインエントリポイント
// ─────────────────────────────────────────────

/**
 * 1ヶ月分の勤務表たたき台を自動生成して返す
 *
 * @param year         - 対象年
 * @param month        - 対象月（1-12）
 * @param employees    - 職員リスト（order 順で渡すこと）
 * @param getRequest   - 希望情報の参照関数（RequestContext.getRequest を渡す）
 * @param getRestTarget - 職員ごとの目標公休日数を返す関数（省略時は全員 8）
 * @param config       - 生成設定（省略時はデフォルト値）
 * @returns            Record<`${empId}:${year}-${month}-${day}`, ShiftSymbol>
 *                     ScheduleContext.bulkSetShift に渡せる形式
 */
export function generateSchedule(
  year: number,
  month: number,
  employees: Employee[],
  getRequest: (
    empId: string,
    year: number,
    month: number,
    day: number
  ) => RequestKind | null,
  getRestTarget: (empId: string) => number = () => 8,
  config: AutoScheduleConfig = DEFAULT_AUTO_CONFIG
): Record<string, ShiftSymbol> {
  const result: Record<string, ShiftSymbol> = {};
  const daysInMonth = getDaysInMonth(year, month);

  // 職員をカテゴリに分類
  // [拡張ポイント] 複数管理栄養士に対応する場合は dietitians[] に変更する
  const dietitian = employees.find((e) => e.isDietitian);
  const fieldWorkers = employees.filter(
    (e) => e.employeeType === "fullTime" && !e.isDietitian
  );
  const partTimers = employees.filter((e) => e.employeeType === "partTime");

  // 勤務カウンターを初期化（5週分を 0 で用意）
  const counters: Record<string, WorkCounter> = {};
  for (const emp of employees) {
    counters[emp.id] = { total: 0, weekly: [0, 0, 0, 0, 0] };
  }

  // 公休カウンターを初期化（実際に割り当てた「公」の日数を追跡）
  const restCounters: Record<string, number> = {};
  for (const emp of employees) {
    restCounters[emp.id] = 0;
  }

  // 早番カウンターを初期化（均等化のため早番回数を追跡）
  const hayabanCounters: Record<string, number> = {};
  for (const emp of employees) {
    hayabanCounters[emp.id] = 0;
  }

  // ─── 1日ずつ順番に処理 ───
  for (let day = 1; day <= daysInMonth; day++) {
    const weekIdx = getWeekIndex(day); // 0-4

    // ブロック（希望休・通常公休）と優先（出勤希望）を判定
    const blocked = new Set<string>();
    const preferred = new Set<string>();
    for (const emp of employees) {
      const req = getRequest(emp.id, year, month, day);
      if (req === "希望休" || req === "通常公休") blocked.add(emp.id);
      if (req === "出勤希望") preferred.add(emp.id);
    }

    // 公休不足を防ぐ安全弁:
    // 今日以降の残り日数（stepRemainder に回せる機会）が
    // 公休残量に満たない職員は今日必ず公休を取る必要がある
    // daysAfterToday = 明日以降の日数。その日数が公休残量より少なければ今日休む
    const daysAfterToday = daysInMonth - day;
    const mustRest = new Set<string>();
    for (const emp of fieldWorkers) {
      if (blocked.has(emp.id)) continue; // already blocked
      const restNeeded = Math.max(0, getRestTarget(emp.id) - (restCounters[emp.id] ?? 0));
      if (restNeeded > daysAfterToday) {
        mustRest.add(emp.id);
      }
    }

    // Steps 2-4 では blocked ∪ mustRest を除外（work候補から外す）
    // stepRemainder では mustRest は通常の公休残量ロジックで処理される
    const blockedForWork = new Set([...blocked, ...mustRest]);

    // この日の割り当て済みIDセット（各ステップで更新していく）
    const assigned = new Set<string>();

    // ── Step1: 管理栄養士 ──
    if (dietitian) {
      stepDietitian(
        dietitian, day, year, month, weekIdx,
        blocked, result, assigned, counters, restCounters
      );
    }

    // ── Step2: 遅番（正職員1名） ──
    stepOsoban(
      fieldWorkers, day, year, month, weekIdx,
      blockedForWork, preferred, assigned, result, counters,
      restCounters, getRestTarget, config
    );

    // ── Step3: 早番（正職員1名 / 前日日勤優先 / 早番回数均等化） ──
    stepHayaban(
      fieldWorkers, day, year, month, weekIdx,
      blockedForWork, preferred, assigned, result, counters,
      restCounters, getRestTarget, hayabanCounters, config
    );

    // ── Step4: 日勤・午前パート（勤務人数 minHeadcount 以上まで） ──
    stepFillCapacity(
      fieldWorkers, partTimers, employees,
      day, year, month, weekIdx,
      blockedForWork, preferred, assigned, result, counters,
      restCounters, getRestTarget, config
    );

    // ── Step5: 残り職員の整理（公休残量に応じて 公 or 日 / パート→空欄） ──
    // 公休は設定日数を絶対に超過しない。理想ペース分散で前半・後半を均す。
    stepRemainder(
      employees, day, year, month, daysInMonth, weekIdx,
      blocked, result, counters, restCounters, getRestTarget
    );
  }

  // ── Phase2: 月全体の再調整 ──
  // 公休・有給・管理栄養士シフトはロックし、変更対象外にする。
  // 勤務日（早/日/遅）のみ入れ替えてバランスを改善する。
  const lockedKeys = new Set<string>();
  for (const [key, shift] of Object.entries(result)) {
    if (shift === "公" || shift === "有" || shift === "管") {
      lockedKeys.add(key);
    }
  }
  rebalanceSchedule(result, employees, year, month, daysInMonth, lockedKeys);

  return result;
}
