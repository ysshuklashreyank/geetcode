import type { Verse } from "./catalog.ts";
import { loadVersePreview } from "./verse-preview.ts";

function normalize(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
}

export function isReferenceQuery(query: string): boolean {
  return /^(?:(?:bg|sb)\s*[/ ]?\s*)?\d+(?:[./]\d+)*(?:-\d+)?$/i.test(query);
}

export function matchesVerseLabel(verse: Verse, query: string): boolean {
  if (!isReferenceQuery(query)) return normalize(verse.label).includes(normalize(query));
  const [, book, number] = /^(?:(bg|sb)[\s/]*)?(.+)$/i.exec(query) ?? [];
  if (!number || (book && !verse.label.toLowerCase().startsWith(`${book.toLowerCase()} `))) return false;
  const ref = number.replaceAll("/", ".");
  const labelNumber = /\d+(?:\.\d+)*(?:-\d+)?$/.exec(verse.label)?.[0];
  if (!labelNumber) return false;
  if (labelNumber === ref || labelNumber.startsWith(`${ref}.`)) return true;
  // Live typing: "2.1" should already show 2.13 and 2.16-17 once a chapter is given.
  if (ref.includes(".") && !ref.includes("-") && labelNumber.startsWith(ref) && /\d/.test(labelNumber[ref.length] ?? "")) return true;

  const [start, end] = labelNumber.split("-");
  if (!start || end === undefined || ref.includes("-")) return false;
  const components = start.split(".");
  const candidate = ref.split(".");
  const startVerse = Number(components.pop());
  const candidateVerse = Number(candidate.pop());
  return components.join(".") === candidate.join(".") &&
    startVerse <= candidateVerse && candidateVerse <= Number(end);
}

interface SearchHit {
  ref: string;
  snippet_translation: string | null;
}

function isSearchHit(value: unknown): value is SearchHit {
  return typeof value === "object" && value !== null &&
    "ref" in value && typeof value.ref === "string" &&
    "snippet_translation" in value &&
    (value.snippet_translation === null || typeof value.snippet_translation === "string");
}

export async function searchVerseText(
  query: string,
  verses: readonly Verse[],
  signal: AbortSignal,
): Promise<{ matches: Set<string>; incomplete: boolean }> {
  const byBook = new Map<string, Map<string, string>>();
  for (const { ref, previewRef } of verses) {
    if (!previewRef) continue;
    const separator = previewRef.indexOf("/");
    if (separator <= 0) throw new Error("Invalid verse preview reference.");
    const book = previewRef.slice(0, separator);
    const refs = byBook.get(book) ?? new Map<string, string>();
    refs.set(previewRef, ref);
    byBook.set(book, refs);
  }

  const matches = new Set<string>();
  const candidates = new Map<string, string>();
  let incomplete = false;
  for (const [book, refs] of byBook) {
    let more = false;
    for (let page = 1; page <= 2; page++) {
      const params = new URLSearchParams({ q: query, book, lang: "en", page: String(page), per_page: "50" });
      const response = await fetch(`https://vedabase.cc/api/v1/search?${params}`, {
        signal: AbortSignal.any([signal, AbortSignal.timeout(8_000)]),
        credentials: "omit",
        referrerPolicy: "no-referrer",
      });
      if (!response.ok) throw new Error(`Vedabase search returned HTTP ${response.status}.`);

      const data: unknown = await response.json();
      if (typeof data !== "object" || data === null || !("has_more" in data) ||
        typeof data.has_more !== "boolean" || !("results" in data) ||
        !Array.isArray(data.results) || !data.results.every(isSearchHit)) {
        throw new Error("Vedabase returned invalid search results.");
      }

      for (const hit of data.results) {
        const ref = refs.get(hit.ref);
        if (ref === undefined) continue;
        if (hit.snippet_translation) matches.add(ref);
        else candidates.set(hit.ref, ref);
      }
      more = data.has_more;
      if (!more) break;
    }
    incomplete ||= more;
  }

  const words = normalize(query).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const pending = [...candidates].filter(([, ref]) => !matches.has(ref));
  // The search API also indexes purports and synonyms; verify text-only candidates.
  for (let i = 0; i < pending.length; i += 4) {
    signal.throwIfAborted();
    const batch = await Promise.allSettled(pending.slice(i, i + 4).map(async ([previewRef, ref]) => {
      const { transliteration, translation } = await loadVersePreview(previewRef);
      const fields = [normalize(transliteration), normalize(translation)];
      if (words.length && fields.some((field) => words.every((word) => field.includes(word)))) matches.add(ref);
    }));
    incomplete ||= batch.some(({ status }) => status === "rejected");
  }
  signal.throwIfAborted();
  return { matches, incomplete };
}
