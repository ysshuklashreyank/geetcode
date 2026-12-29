import assert from "node:assert/strict";
import test from "node:test";
import { dueSummary, loadStats, mostForgotten, saveStats, weeklyMemorized } from "../src/stats.ts";
import { prefetchVerses } from "../src/verse-prefetch.ts";

function memoryStorage(raw) {
  const items = new Map(raw === undefined ? [] : [["geetcode:stats:v1", raw]]);
  return { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => items.set(key, value) };
}

test("stats round-trip and skip malformed entries", () => {
  const storage = memoryStorage(JSON.stringify({
    memorizedOn: { "2.13": "2027-01-05", "2.14": "soon", "2.15": 4 },
    lapses: { "2.13": 2, "2.14": -1, "2.15": 1.5, "2.16": "3" },
  }));
  const stats = loadStats(storage);
  assert.deepEqual([...stats.memorizedOn], [["2.13", "2027-01-05"]]);
  assert.deepEqual([...stats.lapses], [["2.13", 2]]);
  saveStats(storage, stats);
  assert.deepEqual(loadStats(storage), stats);
  for (const raw of ["{", "[]", "null", JSON.stringify({ memorizedOn: [], lapses: null })]) {
    const empty = loadStats(memoryStorage(raw));
    assert.equal(empty.memorizedOn.size + empty.lapses.size, 0, raw);
  }
});

test("weekly counts bucket 7-day windows ending today and ignore other courses", () => {
  const stats = {
    memorizedOn: new Map([
      ["a", "2027-01-28"], ["b", "2027-01-22"], ["c", "2027-01-21"], ["d", "2027-01-01"],
      ["e", "2026-12-31"], ["f", "2027-01-29"], ["other", "2027-01-28"],
    ]),
    lapses: new Map(),
  };
  assert.deepEqual(weeklyMemorized(stats, ["a", "b", "c", "d", "e", "f"], "2027-01-28"), [1, 0, 1, 2]);
});

test("due summary splits due now from due within a week", () => {
  const reviews = new Map([["a", { step: 0, due: "2027-01-01" }], ["b", { step: 1, due: "2027-01-08" }], ["c", { step: 3, due: "2027-01-09" }]]);
  assert.deepEqual(dueSummary(reviews, ["a", "b", "c", "unscheduled"], "2027-01-01"), { now: 2, upcoming: 1 });
});

test("most forgotten ranks by lapse count within the given refs", () => {
  const stats = { memorizedOn: new Map(), lapses: new Map([["a", 1], ["b", 4], ["c", 2], ["d", 3], ["x", 9]]) };
  assert.deepEqual(mostForgotten(stats, ["a", "b", "c", "d"]), [{ ref: "b", count: 4 }, { ref: "d", count: 3 }, { ref: "c", count: 2 }]);
});

function prefetchHarness({ cached = [], failing = [], online = () => true } = {}) {
  const loaded = [];
  const waits = [];
  return {
    loaded,
    waits,
    options: {
      isCached: (ref) => cached.includes(ref) || loaded.includes(ref),
      load: async (ref) => {
        if (failing.includes(ref)) throw new Error("HTTP 429");
        loaded.push(ref);
      },
      canFetch: online,
      wait: async (ms) => { waits.push(ms); },
      delayMs: 100,
    },
  };
}

test("prefetch skips cached and duplicate refs and paces requests", async () => {
  const { loaded, waits, options } = prefetchHarness({ cached: ["b"] });
  const result = await prefetchVerses(["a", "b", "a", "c"], options);
  assert.deepEqual(loaded, ["a", "c"]);
  assert.deepEqual(waits, [100, 100]);
  assert.deepEqual(result, { fetched: 2, failed: 0, complete: true });
});

test("prefetch backs off on errors and stops after repeated failures", async () => {
  const { loaded, waits, options } = prefetchHarness({ failing: ["b", "c", "d"] });
  const result = await prefetchVerses(["a", "b", "c", "d", "e"], options);
  assert.deepEqual(loaded, ["a"]);
  assert.deepEqual(waits, [100, 200, 400]);
  assert.deepEqual(result, { fetched: 1, failed: 3, complete: false });
});

test("prefetch stops when the browser goes offline", async () => {
  let calls = 0;
  const { loaded, options } = prefetchHarness({ online: () => ++calls < 2 });
  const result = await prefetchVerses(["a", "b"], options);
  assert.deepEqual(loaded, ["a"]);
  assert.equal(result.complete, false);
});
