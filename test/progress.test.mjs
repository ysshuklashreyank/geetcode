import assert from "node:assert/strict";
import test from "node:test";
import { sets, unitSevenReview } from "../src/catalog.ts";
import { loadProgress, saveProgress } from "../src/progress.ts";

test("memorizing and unmarking a shared verse updates saved progress for both sets", () => {
  const data = new Map();
  const storage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
  const count = (set, done) =>
    set.groups.flatMap(({ verses }) => verses).filter(({ ref }) => done.has(ref)).length;

  const memorized = loadProgress(storage);
  memorized.add("2.13");
  saveProgress(storage, memorized);

  const reloaded = loadProgress(storage);
  assert.equal(count(sets.bhakti, reloaded), 1);
  assert.equal(count(sets.starter, reloaded), 1);

  reloaded.delete("2.13");
  saveProgress(storage, reloaded);
  assert.deepEqual([...loadProgress(storage)], []);
});

test("progress reader rejects invalid saved data instead of treating it as empty", () => {
  for (const raw of ["{", "null", '["2.13", 3]', '["not a verse"]']) {
    assert.throws(() => loadProgress({ getItem: () => raw }));
  }
});

test("Unit 7 reviews all 35 unique Gita verses, including the six new entries", () => {
  const refs = unitSevenReview.verses.map(({ ref }) => ref);
  assert.equal(refs.length, 35);
  assert.equal(new Set(refs).size, 35);
  assert.deepEqual(refs.slice(-6), ["4.2", "4.34", "18.54", "18.55", "18.65", "18.66"]);
});
