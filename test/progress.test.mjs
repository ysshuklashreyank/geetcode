import assert from "node:assert/strict";
import test from "node:test";
import { courses } from "../src/catalog.ts";
import { loadProgress, loadSavedVerses, saveProgress, saveSavedVerses } from "../src/progress.ts";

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

test("bookmarks reload by verse ID without changing memorization progress", () => {
  const data = new Map([["geetcode:memorized:v1", '["2.13","sb/1/1/1"]']]);
  const storage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
  const saved = loadSavedVerses(storage);
  assert.equal(saved.size, 0);
  saved.add("2.13").add("sb/10/6/37-38").add("sb/12/13/23");
  saveSavedVerses(storage, saved);

  const reloaded = loadSavedVerses(storage);
  assert.deepEqual([...reloaded], ["2.13", "sb/10/6/37-38", "sb/12/13/23"]);
  reloaded.delete("2.13");
  saveSavedVerses(storage, reloaded);
  assert.deepEqual([...loadSavedVerses(storage)], ["sb/10/6/37-38", "sb/12/13/23"]);
  assert.deepEqual([...loadProgress(storage)], ["2.13", "sb/1/1/1"]);
});

test("invalid bookmarks do not replace or invalidate stored progress", () => {
  const data = new Map([
    ["geetcode:memorized:v1", '["2.13"]'],
    ["geetcode:saved:v1", '["sb/9/4/18-20"]'],
  ]);
  const storage = { getItem: (key) => data.get(key) ?? null };
  assert.throws(() => loadSavedVerses(storage), /Unrecognized GeetCode saved verse data/);
  assert.deepEqual([...loadProgress(storage)], ["2.13"]);
});

test("Bhakti Sastri preserves unit order and all 45 entries", () => {
  const { groups } = courses.sastri;
  const units = groups.map(({ verses }) => verses.map(({ ref }) => ref));
  assert.deepEqual(units, [
    ["2.7", "2.13", "2.20", "2.44", "3.27", "4.2", "4.8", "4.9", "4.34", "5.22", "5.29", "6.47"],
    ["7.5", "7.14", "7.19", "8.5", "8.16", "9.2", "9.4", "9.14", "9.25", "9.26", "9.27", "9.29", "10.8", "10.10"],
    ["13.22", "13.23", "14.26", "15.15", "15.7", "18.54", "18.55", "18.65", "18.66"],
    ["nod/1.1.11", "nod/1.1.12", "nod/1.2.234", "nod/1.2.255"],
    ["iso/0b", "iso/1", "noi/1", "noi/2", "noi/3", "noi/4"],
  ]);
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

test("Bhakti Vedanta groups 77 unique syllabus entries into Cantos 7-12", () => {
  const { groups } = courses.vedanta;
  assert.deepEqual(groups.map(({ title, verses }) => [title, verses.length]), [
    ["Canto 7", 9], ["Canto 8", 6], ["Canto 9", 4], ["Canto 10", 40], ["Canto 11", 15], ["Canto 12", 3],
  ]);
  const refs = groups.flatMap(({ verses }, index) => verses.map(({ ref }) => {
    assert.match(ref, new RegExp(`^sb/${index + 7}/\\d+/\\d+(?:-\\d+)?$`));
    return ref;
  }));
  assert.equal(new Set(refs).size, 77);
});

test("Bhakti Vedanta keeps syllabus scope distinct from its Vedabase pages", () => {
  const verses = courses.vedanta.groups.flatMap(({ verses }) => verses);
  const sources = new Map(verses.map(({ ref, label, url, previewRef }) => [ref, [label, url, previewRef]]));
  assert.deepEqual(sources.get("sb/8/3/20"), ["SB 8.3.20", "https://vedabase.cc/sb/8/3/20-21/", undefined]);
  assert.deepEqual(sources.get("sb/9/4/18"), ["SB 9.4.18", "https://vedabase.cc/sb/9/4/18-20/", undefined]);
  assert.deepEqual(sources.get("sb/10/6/37-38"), ["SB 10.6.37-38", "https://vedabase.cc/sb/10/6/37-38/", "sb/10/6/37-38"]);
  assert.deepEqual(sources.get("sb/10/13/60"), ["SB 10.13.60", "https://vedabase.cc/sb/10/13/60/", "sb/10/13/60"]);
  assert.deepEqual(sources.get("sb/10/14/1"), ["SB 10.14.1", "https://vedabase.io/en/library/sb/10/14/1/", undefined]);
  assert.deepEqual(sources.get("sb/12/13/23"), ["SB 12.13.23", "https://vedabase.io/en/library/sb/12/13/23/", undefined]);
});

test("Bhakti Vedanta progress restores paired and link-only entries alongside older courses", () => {
  const legacy = ["2.13", "sb/1/1/1", "10.12-13"];
  let saved = JSON.stringify(legacy);
  const storage = {
    getItem: () => saved,
    setItem: (_key, value) => { saved = value; },
  };
  const progress = loadProgress(storage);
  progress.add("sb/8/3/20").add("sb/10/6/37-38").add("sb/12/13/23");
  saveProgress(storage, progress);
  assert.deepEqual([...loadProgress(storage)], [...legacy, "sb/8/3/20", "sb/10/6/37-38", "sb/12/13/23"]);
});

test("Ratnavali Level 1 keeps 97 entries in chapter order and preserves verse pairs", () => {
  const { groups } = courses.ratnavali;
  assert.deepEqual(groups.map(({ verses }) => verses.length), [1, 18, 6, 8, 3, 6, 12, 5, 14, 5, 1, 2, 2, 3, 3, 1, 1, 6]);
  const verses = groups.flatMap(({ verses }, index) => verses.map((verse) => {
    assert.match(verse.ref, new RegExp(`^${index + 1}\\.\\d+(?:-\\d+)?$`));
    return verse;
  }));
  assert.equal(new Set(verses.map(({ ref }) => ref)).size, 97);
  const pairs = verses.filter(({ ref }) => ref.includes("-"));
  assert.deepEqual(pairs.map(({ ref, previewRef, url, revisedUrl }) => [ref, previewRef, url, revisedUrl]), [
    ["10.12-13", "bg/10/12-13", "https://vedabase.cc/bg/10/12-13/", "https://vedabase.io/en/library/bg/10/12-13/"],
    ["12.6-7", "bg/12/6-7", "https://vedabase.cc/bg/12/6-7/", "https://vedabase.io/en/library/bg/12/6-7/"],
    ["12.13-14", "bg/12/13-14", "https://vedabase.cc/bg/12/13-14/", "https://vedabase.io/en/library/bg/12/13-14/"],
  ]);
});

test("Ratnavali Level 2 keeps its 98 entries and both combined verse links", () => {
  const { groups } = courses.ratnavali2;
  assert.deepEqual(groups.map(({ verses }) => verses.length), [4, 12, 10, 7, 1, 5, 13, 6, 4, 2, 1, 10, 2, 1, 7, 6, 2, 5]);
  const verses = groups.flatMap(({ verses }) => verses);
  assert.equal(new Set(verses.map(({ ref }) => ref)).size, 98);
  const pairs = verses.filter(({ ref }) => ref.includes("-"));
  assert.deepEqual(pairs.map(({ ref, previewRef, url, revisedUrl }) => [ref, previewRef, url, revisedUrl]), [
    ["2.42-43", "bg/2/42-43", "https://vedabase.cc/bg/2/42-43/", "https://vedabase.io/en/library/bg/2/42-43/"],
    ["12.18-19", "bg/12/18-19", "https://vedabase.cc/bg/12/18-19/", "https://vedabase.io/en/library/bg/12/18-19/"],
  ]);
});

test("Both Ratnavali levels reuse Bhakti Sastri verse IDs and round-trip verse pairs", () => {
  const legacy = ["2.13", "sb/1/1/1", "7.5"];
  let saved = JSON.stringify(legacy);
  const storage = {
    getItem: () => saved,
    setItem: (_key, value) => { saved = value; },
  };
  const progress = loadProgress(storage);
  const level1Shared = courses.ratnavali.groups[1].verses.find(({ label }) => label === "BG 2.13");
  const level2Shared = courses.ratnavali2.groups[6].verses.find(({ label }) => label === "BG 7.5");
  assert.ok(level1Shared && progress.has(level1Shared.ref));
  assert.ok(level2Shared && progress.has(level2Shared.ref));
  progress.add("10.12-13").add("12.18-19");
  saveProgress(storage, progress);
  assert.deepEqual([...loadProgress(storage)], [...legacy, "10.12-13", "12.18-19"]);
});

test("progress reader rejects invalid saved data instead of treating it as empty", () => {
  for (const raw of ["{", "null", '["2.13", 3]', '["not a verse"]', '["sb/3/29/11"]']) {
    assert.throws(() => loadProgress({ getItem: () => raw }));
  }
});
