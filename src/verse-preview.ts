interface WordMeaning {
  term: string;
  meaning: string;
}

interface VersePreview {
  devanagari: string;
  transliteration: string;
  translation: string;
  wordMeanings: readonly WordMeaning[];
}

const previews = new Map<string, Promise<VersePreview>>();
const loadedPreviews = new Map<string, VersePreview>();
const storedVersePrefix = "geetcode:verse:v1:";

export function firstVerseLine(transliteration: string): string {
  const lines = transliteration.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  return lines.find((line) => !/\buv[āa]ca[\s:।॥—–.-]*$/iu.test(line)) ?? lines[0] ?? "";
}

function browserStorage(): Storage | undefined {
  try {
    return globalThis.localStorage ?? undefined;
  } catch {
    return undefined;
  }
}

function isStoredPreview(value: unknown): value is VersePreview {
  if (typeof value !== "object" || value === null) return false;
  const { devanagari, transliteration, translation, wordMeanings } = value as Record<string, unknown>;
  return [devanagari, transliteration, translation].every((text) => typeof text === "string" && text.trim() !== "") &&
    Array.isArray(wordMeanings) &&
    wordMeanings.every((entry: unknown) =>
      typeof entry === "object" && entry !== null &&
      typeof (entry as WordMeaning).term === "string" && typeof (entry as WordMeaning).meaning === "string",
    );
}

function readStoredPreview(ref: string): VersePreview | undefined {
  const storage = browserStorage();
  if (!storage) return undefined;
  const key = storedVersePrefix + ref;
  try {
    const raw = storage.getItem(key);
    if (raw === null) return undefined;
    const value: unknown = JSON.parse(raw);
    if (isStoredPreview(value)) return value;
  } catch {
    // Unreadable or corrupt entries fall through to removal and a fresh fetch.
  }
  try {
    storage.removeItem(key);
  } catch {
    // Storage is unavailable; the verse is fetched again.
  }
  return undefined;
}

function storePreview(ref: string, preview: VersePreview): void {
  try {
    browserStorage()?.setItem(storedVersePrefix + ref, JSON.stringify(preview));
  } catch {
    // Storage full or blocked; previews still work from the network.
  }
}

export function isVerseStored(ref: string): boolean {
  return readStoredPreview(ref) !== undefined;
}

/** Returns a verse already in memory or browser storage without fetching it. */
export function peekVersePreview(ref: string): VersePreview | undefined {
  const loaded = loadedPreviews.get(ref);
  if (loaded || previews.has(ref)) return loaded;
  const stored = readStoredPreview(ref);
  if (stored) {
    loadedPreviews.set(ref, stored);
    previews.set(ref, Promise.resolve(stored));
  }
  return stored;
}

export function loadVersePreview(ref: string): Promise<VersePreview> {
  const cached = previews.get(ref);
  if (cached) return cached;

  const stored = readStoredPreview(ref);
  if (stored) {
    const ready = Promise.resolve(stored);
    loadedPreviews.set(ref, stored);
    previews.set(ref, ready);
    return ready;
  }

  const pending = fetchVersePreview(ref).then((preview) => {
    storePreview(ref, preview);
    loadedPreviews.set(ref, preview);
    return preview;
  }, (error: unknown) => {
    previews.delete(ref);
    throw error;
  });
  previews.set(ref, pending);
  return pending;
}

function parseWordMeanings(synonyms: unknown): WordMeaning[] {
  if (synonyms == null) return [];
  if (typeof synonyms === "string") {
    const text = synonyms.trim();
    if (!text) return [];
    const entries = text.split(/;\s*(?=\*[^*\r\n]+\*\s*\u2014)/u);
    const meanings = [];
    for (const entry of entries) {
      const [, term, meaning] = /^\s*\*([^*\r\n]+)\*\s*\u2014\s*(.+)$/su.exec(entry) ?? [];
      if (!term?.trim() || !meaning?.trim()) break;
      meanings.push({ term: term.trim(), meaning: meaning.trim() });
    }
    if (meanings.length === entries.length) return meanings;
  }
  console.warn("Vedabase returned unrecognized word meanings.");
  return [];
}

async function fetchVersePreview(ref: string): Promise<VersePreview> {
  const path = ref.split("/").map(encodeURIComponent).join("/");
  const response = await fetch(`https://vedabase.cc/api/v1/verse/${path}?lang=en`, {
    signal: AbortSignal.timeout(8_000),
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
  if (!response.ok) throw new Error(`Vedabase returned HTTP ${response.status}.`);

  const data: unknown = await response.json();
  if (
    typeof data !== "object" || data === null ||
    !("ref" in data) || data.ref !== ref ||
    !("lang" in data) || data.lang !== "en" ||
    !("format" in data) || data.format !== "markdown" ||
    !("devanagari" in data) || typeof data.devanagari !== "string" ||
    !("verse_text" in data) || typeof data.verse_text !== "string" ||
    !("translation" in data) || typeof data.translation !== "string"
  ) {
    throw new Error("Vedabase did not return the expected verse and translation.");
  }

  const preview = {
    devanagari: data.devanagari.replace(/^> /gm, ""),
    transliteration: data.verse_text.replace(/^> /gm, ""),
    translation: data.translation.replace(/^\*\*([\s\S]*)\*\*$/, "$1"),
  };
  if (Object.values(preview).some((text) => !text.trim())) {
    throw new Error("Vedabase returned incomplete verse text.");
  }
  return {
    ...preview,
    wordMeanings: parseWordMeanings("synonyms" in data ? data.synonyms : undefined),
  };
}
