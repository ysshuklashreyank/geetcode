import { courses } from "./catalog.ts";

const PROGRESS_KEY = "geetcode:memorized:v1";
const SAVED_KEY = "geetcode:saved:v1";
const VERSE_REF = /^[1-9]\d*\.[1-9]\d*$/;
const syllabusRefs = new Set(Object.values(courses).flatMap(({ groups }) =>
  groups.flatMap(({ verses }) => verses.map(({ ref }) => ref)),
));

function loadVerseRefs(raw: string | null, kind: string): Set<string> {
  if (raw === null) return new Set();

  const parsed: unknown = JSON.parse(raw);
  if (
    !Array.isArray(parsed) ||
    !parsed.every((ref): ref is string =>
      typeof ref === "string" && (VERSE_REF.test(ref) || syllabusRefs.has(ref)),
    )
  ) {
    throw new Error(`Unrecognized GeetCode ${kind} data.`);
  }

  return new Set(parsed);
}

export function loadProgress(storage: Pick<Storage, "getItem">): Set<string> {
  return loadVerseRefs(storage.getItem(PROGRESS_KEY), "progress");
}

export function saveProgress(
  storage: Pick<Storage, "setItem">,
  memorized: ReadonlySet<string>,
): void {
  storage.setItem(PROGRESS_KEY, JSON.stringify([...memorized]));
}

export function loadSavedVerses(storage: Pick<Storage, "getItem">): Set<string> {
  return loadVerseRefs(storage.getItem(SAVED_KEY), "saved verse");
}

export function saveSavedVerses(
  storage: Pick<Storage, "setItem">,
  saved: ReadonlySet<string>,
): void {
  storage.setItem(SAVED_KEY, JSON.stringify([...saved]));
}
