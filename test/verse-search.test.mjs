import assert from "node:assert/strict";
import test from "node:test";
import { courses } from "../src/catalog.ts";
import { isReferenceQuery, matchesVerseLabel, matchesVerseText, searchVerseText, vedabaseSpelling } from "../src/verse-search.ts";

test("transliteration matches ignore diacritics, word breaks, and common English spellings", () => {
  const verse = { transliteration: "dehino 'smin yathā dehe\nkaumāraṁ yauvanaṁ jarā", translation: "Śrī Kṛṣṇa said" };
  for (const query of ["dehinosmin", "dehino smin yatha", "yauvanam jaraa", "shri krishna"]) {
    assert.equal(matchesVerseText(verse, query), true, query);
  }
  assert.equal(matchesVerseText(verse, "dehino arjuna"), false);
  assert.equal(vedabaseSpelling("Shri Krishna prakriti"), "sri krsna prakrti");
});

test("reference search distinguishes chapters and finds a verse within a grouped entry", () => {
  const [chapter2, chapter12] = [courses.ratnavali2.groups[1], courses.ratnavali2.groups[11]];
  assert.equal(isReferenceQuery("BG 2/43"), true);
  assert.deepEqual(chapter2.verses.filter((verse) => matchesVerseLabel(verse, "BG 2/43")).map(({ ref }) => ref), ["2.42-43"]);
  assert.equal(chapter12.verses.some((verse) => matchesVerseLabel(verse, "2")), false);
  assert.equal(chapter2.verses.some((verse) => matchesVerseLabel(verse, "SB 2.43")), false);
});

test("partial references match while typing without crossing chapters", () => {
  const verses = courses.ratnavali2.groups.flatMap(({ verses }) => verses);
  const labels = (query) => verses.filter((verse) => matchesVerseLabel(verse, query)).map(({ label }) => label);
  assert.ok(labels("2.4").includes("BG 2.42-43"));
  assert.ok(labels("bg 2.1").every((label) => label.startsWith("BG 2.1")));
  assert.equal(labels("2.1").some((label) => label.startsWith("BG 12.")), false);
});

test("text search finds translation and transliteration but excludes purport-only and off-list results", async (t) => {
  const wanted = courses.ratnavali.groups[1].verses.filter(({ ref }) => ["2.7", "2.12", "2.13"].includes(ref));
  t.mock.method(globalThis, "fetch", async (url) => {
    const request = new URL(url);
    if (request.pathname.endsWith("/search")) {
      assert.equal(request.searchParams.get("book"), "bg");
      assert.equal(request.searchParams.get("q"), "dehino");
      return Response.json({
        has_more: false,
        results: [
          { ref: "bg/2/7", snippet_translation: "<mark>dehino</mark>" },
          { ref: "bg/2/12", snippet_translation: null },
          { ref: "bg/2/13", snippet_translation: null },
          { ref: "bg/18/1", snippet_translation: "<mark>dehino</mark>" },
        ],
      });
    }
    const ref = request.pathname.replace("/api/v1/verse/", "");
    assert.ok(["bg/2/12", "bg/2/13"].includes(ref));
    return Response.json({
      ref,
      lang: "en",
      format: "markdown",
      devanagari: "> Sample script",
      verse_text: ref === "bg/2/13" ? "> dehino 'smin" : "> Another verse",
      translation: "**Sample translation**",
    });
  });

  const { matches, incomplete } = await searchVerseText("dehino", wanted, new AbortController().signal);
  assert.deepEqual([...matches], ["2.7", "2.13"]);
  assert.equal(incomplete, false);
});

test("text search retries Vedabase with transliteration spelling when the English spelling finds nothing", async (t) => {
  const wanted = courses.ratnavali.groups[1].verses.filter(({ ref }) => ref === "2.7");
  const queries = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    const q = new URL(url).searchParams.get("q");
    queries.push(q);
    return Response.json({
      has_more: false,
      results: q === "krsna" ? [{ ref: "bg/2/7", snippet_translation: "<mark>K???a</mark>" }] : [],
    });
  });
  const { matches } = await searchVerseText("krishna", wanted, new AbortController().signal);
  assert.deepEqual(queries, ["krishna", "krsna"]);
  assert.deepEqual([...matches], ["2.7"]);
});
