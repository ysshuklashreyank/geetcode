import assert from "node:assert/strict";
import test from "node:test";
import { addDays, isReviewDue, loadReviews, saveReviews, scheduleReview } from "../src/review.ts";

function memoryStorage(raw) {
  const items = new Map(raw === undefined ? [] : [["geetcode:review:v1", raw]]);
  return { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => items.set(key, value) };
}

test("recalled verses climb 1, 3, 7, 30 days and stay at 30; a lapse restarts at 1", () => {
  const reviews = new Map();
  scheduleReview(reviews, "2.13", "2026-12-29", false);
  assert.deepEqual(reviews.get("2.13"), { step: 0, due: "2026-12-30" });
  const dues = [];
  for (let i = 0; i < 4; i++) {
    scheduleReview(reviews, "2.13", "2026-12-30", true);
    dues.push(reviews.get("2.13").due);
  }
  assert.deepEqual(dues, ["2027-01-02", "2027-01-06", "2027-01-29", "2027-01-29"]);
  scheduleReview(reviews, "2.13", "2027-01-29", false);
  assert.deepEqual(reviews.get("2.13"), { step: 0, due: "2027-01-30" });
});

test("due check treats unscheduled memorized verses as due and compares calendar days", () => {
  const reviews = new Map([["2.7", { step: 1, due: "2027-03-01" }]]);
  assert.equal(isReviewDue(reviews, "2.7", "2027-02-28"), false);
  assert.equal(isReviewDue(reviews, "2.7", "2027-03-01"), true);
  assert.equal(isReviewDue(reviews, "4.2", "2027-02-28"), true);
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
});

test("review schedules round-trip and malformed entries are skipped", () => {
  const storage = memoryStorage();
  saveReviews(storage, new Map([["2.13", { step: 2, due: "2027-01-05" }]]));
  assert.deepEqual([...loadReviews(storage)], [["2.13", { step: 2, due: "2027-01-05" }]]);
  assert.equal(loadReviews(memoryStorage("{bad")).size, 0);
  assert.deepEqual([...loadReviews(memoryStorage(JSON.stringify({
    "2.7": { step: 9, due: "2027-01-01" },
    "2.20": { step: 1, due: "tomorrow" },
    "4.2": { step: 3, due: "2027-02-01" },
  })))], [["4.2", { step: 3, due: "2027-02-01" }]]);
});
