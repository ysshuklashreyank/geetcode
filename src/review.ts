const REVIEW_KEY = "geetcode:review:v1";
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Days until the next review after each successful recall; the last interval repeats. */
export const reviewIntervals = [1, 3, 7, 30] as const;

export interface ReviewEntry {
  step: number;
  due: string;
}

export function dayKey(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function addDays(day: string, days: number): string {
  const [year, month, date] = day.split("-").map(Number);
  return dayKey(new Date(year ?? 0, (month ?? 1) - 1, (date ?? 1) + days));
}

/** Loads review schedules, skipping malformed entries so one bad record never hides the rest. */
export function loadReviews(storage: Pick<Storage, "getItem">): Map<string, ReviewEntry> {
  const reviews = new Map<string, ReviewEntry>();
  const raw = storage.getItem(REVIEW_KEY);
  if (raw === null) return reviews;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return reviews;
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return reviews;
  for (const [ref, entry] of Object.entries(parsed)) {
    if (typeof entry !== "object" || entry === null) continue;
    const { step, due } = entry as Record<string, unknown>;
    if (typeof step === "number" && Number.isInteger(step) && step >= 0 && step < reviewIntervals.length &&
      typeof due === "string" && DAY.test(due)) {
      reviews.set(ref, { step, due });
    }
  }
  return reviews;
}

export function saveReviews(storage: Pick<Storage, "setItem">, reviews: ReadonlyMap<string, ReviewEntry>): void {
  storage.setItem(REVIEW_KEY, JSON.stringify(Object.fromEntries(reviews)));
}

/** Schedules the next review: recalled verses move up one interval, lapsed or new verses restart at the first. */
export function scheduleReview(reviews: Map<string, ReviewEntry>, ref: string, today: string, recalled: boolean): void {
  const previous = reviews.get(ref);
  const step = recalled && previous ? Math.min(previous.step + 1, reviewIntervals.length - 1) : 0;
  reviews.set(ref, { step, due: addDays(today, reviewIntervals[step] ?? 1) });
}

/** Memorized verses without a schedule (marked before reviews existed) count as due. */
export function isReviewDue(reviews: ReadonlyMap<string, ReviewEntry>, ref: string, today: string): boolean {
  const entry = reviews.get(ref);
  return entry === undefined || entry.due <= today;
}
