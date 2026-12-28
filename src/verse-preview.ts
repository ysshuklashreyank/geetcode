interface VersePreview {
  devanagari: string;
  transliteration: string;
  translation: string;
}

const previews = new Map<string, Promise<VersePreview>>();

export function loadVersePreview(ref: string): Promise<VersePreview> {
  const cached = previews.get(ref);
  if (cached) return cached;

  const pending = fetchVersePreview(ref).catch((error: unknown) => {
    previews.delete(ref);
    throw error;
  });
  previews.set(ref, pending);
  return pending;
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
  return preview;
}
