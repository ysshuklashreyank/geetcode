import assert from "node:assert/strict";
import test from "node:test";
import { firstVerseLine, loadVersePreview } from "../src/verse-preview.ts";

test("opening line skips speaker headings and keeps the original diacritics", () => {
  assert.equal(firstVerseLine("\r\narjuna uv\u0101ca:\r\n  dharma-k\u1e63etre\r\nnext line"), "dharma-k\u1e63etre");
  assert.equal(firstVerseLine("first line\nsecond line"), "first line");
});

test("failed requests can be retried and successful previews are cached by reference", async (t) => {
  const data = {
    ref: "bg/2/13",
    lang: "en",
    format: "markdown",
    devanagari: "> Sample script\n> Second line",
    verse_text: "> Sample transliteration",
    translation: "**Sample translation**",
  };
  const responses = [
    new Response(null, { status: 429 }),
    Response.json({ ...data, ref: "bg/2/14" }),
    Response.json({ ...data, translation: null }),
    Response.json(data),
    Response.json({ ...data, ref: "iso/0b", translation: "**Another translation**" }),
  ];
  const fetchMock = t.mock.method(globalThis, "fetch", async (url) => {
    const ref = responses.length === 1 ? "iso/0b" : "bg/2/13";
    assert.equal(url, `https://vedabase.cc/api/v1/verse/${ref}?lang=en`);
    const response = responses.shift();
    assert.ok(response, "A successful response should be cached");
    return response;
  });

  const loadGita = () => loadVersePreview("bg/2/13");
  await assert.rejects(loadGita(), /HTTP 429/);
  await assert.rejects(loadGita(), /expected verse/);
  await assert.rejects(loadGita(), /expected verse/);
  const [preview, concurrent] = await Promise.all([loadGita(), loadGita()]);
  assert.deepEqual(preview, {
    devanagari: "Sample script\nSecond line",
    transliteration: "Sample transliteration",
    translation: "Sample translation",
    wordMeanings: [],
  });

  assert.deepEqual(concurrent, preview);
  assert.equal(fetchMock.mock.callCount(), 4);
  assert.equal((await loadVersePreview("iso/0b")).translation, "Another translation");
  assert.deepEqual(await loadGita(), preview);
  assert.equal(fetchMock.mock.callCount(), 5);
});

test("word meanings keep phrases, punctuation, and diacritics without blocking the preview", async (t) => {
  const inputs = new Map([
    ["bg/1/1", "*dharma-k\u1e63etre kuru-k\u1e63etre*\u2014at a sacred field; in Kuruksetra; *uv\u0101ca*\u2014said."],
    ["bg/1/2", null],
    ["bg/1/3", "   "],
    ["bg/1/4", 42],
  ]);
  t.mock.method(globalThis, "fetch", async (url) => {
    const ref = new URL(url).pathname.replace("/api/v1/verse/", "");
    assert.ok(inputs.has(ref));
    return Response.json({
      ref,
      lang: "en",
      format: "markdown",
      devanagari: "> Sample script",
      verse_text: "> Sample transliteration",
      translation: "**Sample translation**",
      synonyms: inputs.get(ref),
    });
  });
  const warning = t.mock.method(console, "warn", () => {});

  assert.deepEqual((await loadVersePreview("bg/1/1")).wordMeanings, [
    { term: "dharma-k\u1e63etre kuru-k\u1e63etre", meaning: "at a sacred field; in Kuruksetra" },
    { term: "uv\u0101ca", meaning: "said." },
  ]);
  for (const ref of ["bg/1/2", "bg/1/3", "bg/1/4"]) {
    const preview = await loadVersePreview(ref);
    assert.deepEqual(preview.wordMeanings, []);
    assert.equal(preview.translation, "Sample translation");
  }
  assert.equal(warning.mock.callCount(), 1);
});
