import { courseIds, type CourseId } from "./catalog.ts";

const VIEW_KEY = "geetcode:view:v1";
const SECTION_ID = /^group-[a-z0-9]+-sections-\d+$/;

export interface ViewState {
  course: CourseId;
  expandedSections: Record<string, boolean>;
  remainingOnly: boolean;
  savedOnly: boolean;
  showFirstLines: boolean;
}

export function defaultViewState(): ViewState {
  return { course: "sastri", expandedSections: {}, remainingOnly: false, savedOnly: false, showFirstLines: true };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Invalid or partial data falls back field by field; view preferences never block the checklist.
export function loadViewState(storage: Pick<Storage, "getItem">): ViewState {
  const state = defaultViewState();
  const raw = storage.getItem(VIEW_KEY);
  if (raw === null) return state;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return state;
  }
  if (!isRecord(parsed)) return state;

  if (courseIds.includes(parsed.course as CourseId)) state.course = parsed.course as CourseId;
  if (typeof parsed.remainingOnly === "boolean") state.remainingOnly = parsed.remainingOnly;
  if (typeof parsed.savedOnly === "boolean") state.savedOnly = parsed.savedOnly;
  if (typeof parsed.showFirstLines === "boolean") state.showFirstLines = parsed.showFirstLines;
  if (isRecord(parsed.expandedSections)) {
    for (const [id, expanded] of Object.entries(parsed.expandedSections)) {
      if (SECTION_ID.test(id) && typeof expanded === "boolean") state.expandedSections[id] = expanded;
    }
  }
  return state;
}

export function saveViewState(storage: Pick<Storage, "setItem">, state: ViewState): void {
  storage.setItem(VIEW_KEY, JSON.stringify(state));
}
