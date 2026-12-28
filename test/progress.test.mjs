import assert from "node:assert/strict";
import test from "node:test";
import { courses } from "../src/catalog.ts";
import { loadProgress, saveProgress } from "../src/progress.ts";

test("memorizing and unmarking a verse updates saved progress", () => {
  const data = new Map();
  const storage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
  const memorized = loadProgress(storage);
  memorized.add("2.13");
  saveProgress(storage, memorized);

  const reloaded = loadProgress(storage);
  assert.deepEqual([...reloaded], ["2.13"]);

  reloaded.delete("2.13");
  saveProgress(storage, reloaded);
  assert.deepEqual([...loadProgress(storage)], []);
});

test("Bhakti Sastri preserves unit order and all 45 cumulative entries", () => {
  const { groups, review } = courses.sastri;
  const units = groups.map(({ verses }) => verses.map(({ ref }) => ref));
  assert.deepEqual(units, [
    ["2.7", "2.44", "2.13", "2.20", "3.27", "4.2", "4.8", "4.9", "4.34", "5.22", "5.29", "6.47"],
    ["7.5", "7.14", "7.19", "8.5", "8.16", "9.2", "9.4", "9.14", "9.25", "9.26", "9.27", "9.29", "10.8", "10.10"],
    ["13.22", "13.23", "14.26", "15.15", "15.7", "18.54", "18.55", "18.65", "18.66"],
    ["nod/1.1.11", "nod/1.1.12", "nod/1.2.234", "nod/1.2.255"],
    ["iso/0b", "iso/1", "noi/1", "noi/2", "noi/3", "noi/4"],
  ]);
  assert.deepEqual(review?.verses.map(({ ref }) => ref), units.flat());
  assert.equal(new Set(units.flat()).size, 45);
});

test("Bhakti Vaibhav groups 75 unique entries by canto and keeps the verse pair together", () => {
  const cantos = courses.vaibhav.groups;
  assert.deepEqual(cantos.map(({ verses }) => verses.length), [16, 7, 17, 11, 11, 13]);
  const refs = cantos.flatMap(({ verses }, index) => verses.map(({ ref }) => {
    assert.match(ref, new RegExp(`^sb/${index + 1}/\\d+/\\d+(?:-\\d+)?$`));
    return ref;
  }));
  assert.equal(new Set(refs).size, 75);
  const pair = cantos[2].verses.find(({ label }) => label === "SB 3.29.11-12");
  assert.equal(pair?.previewRef, "sb/3/29/11-12");
  assert.equal(pair?.url, "https://vedabase.cc/sb/3/29/11-12/");
});

test("Bhakti Vaibhav progress round-trips without losing existing Bhakti Sastri progress", () => {
  const legacy = ["2.13", "iso/1", "noi/1", "nod/1.1.11"];
  let saved = JSON.stringify(legacy);
  const storage = {
    getItem: () => saved,
    setItem: (_key, value) => { saved = value; },
  };
  const progress = loadProgress(storage);
  progress.add("sb/1/1/1").add("sb/3/29/11-12");
  saveProgress(storage, progress);
  assert.deepEqual([...loadProgress(storage)], [...legacy, "sb/1/1/1", "sb/3/29/11-12"]);
});

test("progress reader rejects invalid saved data instead of treating it as empty", () => {
  for (const raw of ["{", "null", '["2.13", 3]', '["not a verse"]', '["sb/3/29/11"]']) {
    assert.throws(() => loadProgress({ getItem: () => raw }));
  }
});
