import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import test from "node:test";
import { audioUrl, courses } from "../src/catalog.ts";

test("every Ratnavali Level 1 entry has a recording and no file is orphaned", () => {
  const urls = courses.ratnavali.groups.flatMap(({ verses }) => verses.map(audioUrl));
  assert.equal(urls.length, 97);
  for (const url of urls) assert.ok(url && existsSync(new URL(`../public/${url}`, import.meta.url)), url);
  const files = readdirSync(new URL("../public/audio/ratnavali/", import.meta.url));
  assert.deepEqual(files.sort(), urls.map((url) => url.split("/").at(-1)).sort());
});

test("recordings attach to the same Gita verse in other lists but never to Bhagavatam or other books", () => {
  const sastri = courses.sastri.groups.flatMap(({ verses }) => verses);
  assert.equal(audioUrl(sastri.find(({ ref }) => ref === "2.13")), "audio/ratnavali/2.13.mp3");
  assert.equal(audioUrl(sastri.find(({ ref }) => ref === "iso/1")), undefined);
  for (const id of ["vaibhav", "vedanta"]) {
    assert.ok(courses[id].groups.every(({ verses }) => verses.every((verse) => audioUrl(verse) === undefined)), id);
  }
});
