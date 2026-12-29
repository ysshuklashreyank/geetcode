import assert from "node:assert/strict";
import test from "node:test";
import { defaultViewState, loadViewState, saveViewState } from "../src/view-state.ts";

function memoryStorage(raw) {
  const items = new Map(raw === undefined ? [] : [["geetcode:view:v1", raw]]);
  return { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => items.set(key, value) };
}

test("view state round-trips course, open sections, filters, and first-line visibility", () => {
  const storage = memoryStorage();
  const state = {
    course: "ratnavali2",
    expandedSections: { "group-ratnavali2-sections-0": false, "group-ratnavali2-sections-3": true },
    remainingOnly: true,
    savedOnly: true,
    showFirstLines: false,
  };
  saveViewState(storage, state);
  assert.deepEqual(loadViewState(storage), state);
});

test("invalid view state falls back field by field instead of failing", () => {
  assert.deepEqual(loadViewState(memoryStorage("{not json")), defaultViewState());
  assert.deepEqual(loadViewState(memoryStorage("[]")), defaultViewState());
  assert.deepEqual(loadViewState(memoryStorage(JSON.stringify({
    course: "unknown",
    savedOnly: "yes",
    remainingOnly: true,
    expandedSections: { "group-vaibhav-sections-2": true, "<img src=x>": true, "group-vaibhav-sections-1": "open" },
  }))), { ...defaultViewState(), remainingOnly: true, expandedSections: { "group-vaibhav-sections-2": true } });
});
