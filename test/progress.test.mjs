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
  assert.equal(count(sets.full, reloaded), 1);
  assert.equal(count(sets.starter, reloaded), 1);

  reloaded.delete("2.13");
  saveProgress(storage, reloaded);
  assert.deepEqual([...loadProgress(storage)], []);
});

test("full syllabus preserves unit order, shared Gita IDs, and all 45 cumulative entries", () => {
  const units = sets.full.groups.map(({ verses }) => verses.map(({ ref }) => ref));
  assert.deepEqual(units, [
    ["2.7", "2.44", "2.13", "2.20", "3.27", "4.2", "4.8", "4.9", "4.34", "5.22", "5.29", "6.47"],
    ["7.5", "7.14", "7.19", "8.5", "8.16", "9.2", "9.4", "9.14", "9.25", "9.26", "9.27", "9.29", "10.8", "10.10"],
    ["13.22", "13.23", "14.26", "15.15", "15.7", "18.54", "18.55", "18.65", "18.66"],
    ["nod/1.1.11", "nod/1.1.12", "nod/1.2.234", "nod/1.2.255"],
    ["iso/0b", "iso/1", "noi/1", "noi/2", "noi/3", "noi/4"],
  ]);
  assert.deepEqual(new Set(units.slice(0, 3).flat()), new Set(unitSevenReview.verses.map(({ ref }) => ref)));
  assert.deepEqual(sets.full.review.verses.map(({ ref }) => ref), units.flat());
  assert.equal(new Set(units.flat()).size, 45);
});

test("legacy progress and book-specific entries round-trip together", () => {
  let saved = '["2.13"]';
  const storage = {
    getItem: () => saved,
    setItem: (_key, value) => { saved = value; },
  };
  const progress = loadProgress(storage);
  progress.add("iso/1").add("noi/1").add("nod/1.1.11");
  saveProgress(storage, progress);
  assert.deepEqual([...loadProgress(storage)], ["2.13", "iso/1", "noi/1", "nod/1.1.11"]);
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
