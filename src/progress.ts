const STORAGE_KEY = "geetcode:memorized:v1";
const VERSE_REF = /^[1-9]\d*\.[1-9]\d*$/;

export function loadProgress(storage: Pick<Storage, "getItem">): Set<string> {
  const raw = storage.getItem(STORAGE_KEY);
  if (raw === null) return new Set();

  const parsed: unknown = JSON.parse(raw);
  if (
    !Array.isArray(parsed) ||
    !parsed.every((ref): ref is string => typeof ref === "string" && VERSE_REF.test(ref))
  ) {
    throw new Error("Unrecognized GeetCode progress data.");
  }

  return new Set(parsed);
}

export function saveProgress(
  storage: Pick<Storage, "setItem">,
  memorized: ReadonlySet<string>,
): void {
  storage.setItem(STORAGE_KEY, JSON.stringify([...memorized]));
}
