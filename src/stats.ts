import { addDays, isReviewDue, type ReviewEntry } from "./review.ts";

const STATS_KEY = "geetcode:stats:v1";
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export interface Stats {
  /** Day each verse was last marked memorized. Verses marked before stats existed have no day. */
  memorizedOn: Map<string, string>;
  /** Times each verse was forgotten in a review session. */
  lapses: Map<string, number>;
}

function readRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

/** Loads stats, skipping malformed entries so one bad record never hides the rest. */
export function loadStats(storage: Pick<Storage, "getItem">): Stats {
  const stats: Stats = { memorizedOn: new Map(), lapses: new Map() };
  const raw = storage.getItem(STATS_KEY);
  if (raw === null) return stats;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return stats;
  }
  const { memorizedOn, lapses } = readRecord(parsed);
  for (const [ref, day] of Object.entries(readRecord(memorizedOn))) {
    if (typeof day === "string" && DAY.test(day)) stats.memorizedOn.set(ref, day);
  }
  for (const [ref, count] of Object.entries(readRecord(lapses))) {
    if (typeof count === "number" && Number.isInteger(count) && count > 0) stats.lapses.set(ref, count);
  }
  return stats;
}

export function saveStats(storage: Pick<Storage, "setItem">, stats: Stats): void {
  storage.setItem(STATS_KEY, JSON.stringify({
    memorizedOn: Object.fromEntries(stats.memorizedOn),
    lapses: Object.fromEntries(stats.lapses),
  }));
}

/** Memorized counts per 7-day window, oldest first; the last window ends today. */
export function weeklyMemorized(stats: Stats, refs: Iterable<string>, today: string, weeks = 4): number[] {
  const counts = Array.from({ length: weeks }, () => 0);
  const start = addDays(today, -7 * weeks + 1);
  for (const ref of refs) {
    const day = stats.memorizedOn.get(ref);
    if (!day || day < start || day > today) continue;
    let week = weeks - 1;
    while (week > 0 && day < addDays(today, -7 * (weeks - week) + 1)) week -= 1;
    counts[week] = (counts[week] ?? 0) + 1;
  }
  return counts;
}

/** Memorized refs that are due now, and those coming due within the next `days` days. */
export function dueSummary(
  reviews: ReadonlyMap<string, ReviewEntry>, memorized: Iterable<string>, today: string, days = 7,
): { now: number; upcoming: number } {
  const horizon = addDays(today, days);
  let now = 0;
  let upcoming = 0;
  for (const ref of memorized) {
    if (isReviewDue(reviews, ref, today)) now += 1;
    else if ((reviews.get(ref)?.due ?? "") <= horizon) upcoming += 1;
  }
  return { now, upcoming };
}

/** Most-forgotten refs, highest count first; ties keep the given order. */
export function mostForgotten(stats: Stats, refs: readonly string[], limit = 3): { ref: string; count: number }[] {
  return refs
    .map((ref) => ({ ref, count: stats.lapses.get(ref) ?? 0 }))
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}
