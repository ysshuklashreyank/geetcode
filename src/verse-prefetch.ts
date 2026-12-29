export interface PrefetchOptions {
  isCached(ref: string): boolean;
  load(ref: string): Promise<unknown>;
  /** False when offline or the user asked to save data; prefetch stops and can be restarted later. */
  canFetch(): boolean;
  wait(ms: number): Promise<void>;
  /** Pause between network requests; Vedabase allows 120 verse requests per minute. */
  delayMs?: number;
  maxFailures?: number;
}

export interface PrefetchResult {
  fetched: number;
  failed: number;
  complete: boolean;
}

/** Downloads uncached verses one at a time, backing off on errors and giving up after repeated failures. */
export async function prefetchVerses(refs: Iterable<string>, options: PrefetchOptions): Promise<PrefetchResult> {
  const { isCached, load, canFetch, wait, delayMs = 1_000, maxFailures = 3 } = options;
  let fetched = 0;
  let failed = 0;
  let failures = 0;
  for (const ref of new Set(refs)) {
    if (isCached(ref)) continue;
    if (!canFetch()) return { fetched, failed, complete: false };
    try {
      await load(ref);
      fetched += 1;
      failures = 0;
      await wait(delayMs);
    } catch {
      failed += 1;
      failures += 1;
      if (failures >= maxFailures) return { fetched, failed, complete: false };
      await wait(delayMs * 2 ** failures);
    }
  }
  return { fetched, failed, complete: failed === 0 };
}
