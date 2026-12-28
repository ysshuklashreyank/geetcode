import { sets, unitSevenReview } from "./catalog.ts";
import type { SetId } from "./catalog.ts";
import { loadProgress, saveProgress } from "./progress.ts";

function requireElement<T extends HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing checklist element: ${selector}`);
  return element;
}

const setButtons = {
  bhakti: requireElement<HTMLButtonElement>("#bhakti-set"),
  starter: requireElement<HTMLButtonElement>("#starter-set"),
};
const title = requireElement("#set-title");
const description = requireElement("#set-description");
const progressBar = requireElement<HTMLProgressElement>("#progress-bar");
const progressCount = requireElement("#progress-count");
const remainingOnly = requireElement<HTMLInputElement>("#remaining-only");
const reviewToggle = requireElement<HTMLButtonElement>("#review-toggle");
const verseGroups = requireElement("#verse-groups");
const emptyState = requireElement("#empty-state");
const storageWarning = requireElement("#storage-warning");

let activeSet: SetId = "bhakti";
let reviewMode = false;
let memorized = new Set<string>();
let canSave = true;

function warnStorage(message: string): void {
  storageWarning.hidden = false;
  storageWarning.textContent = message;
}

try {
  memorized = loadProgress(window.localStorage);
} catch {
  canSave = false;
  warnStorage("Saved progress could not be read. Changes will last only until you leave or reload.");
}

interface RenderedRow {
  ref: string;
  row: HTMLLIElement;
  checkbox: HTMLInputElement;
}

interface RenderedGroup {
  section: HTMLElement;
  count: HTMLElement;
  rows: RenderedRow[];
}

let renderedGroups: RenderedGroup[] = [];

function updateProgress(): void {
  const verses = sets[activeSet].groups.flatMap((group) => group.verses);
  const done = verses.filter(({ ref }) => memorized.has(ref)).length;
  progressBar.max = verses.length;
  progressBar.value = done;
  progressCount.textContent = `${done} of ${verses.length} memorized`;
}

function updateVisibility(): void {
  let visibleRows = 0;
  for (const { section, count, rows } of renderedGroups) {
    let done = 0;
    let visible = 0;
    for (const { ref, row } of rows) {
      const isDone = memorized.has(ref);
      if (isDone) done += 1;
      row.hidden = remainingOnly.checked && isDone;
      if (!row.hidden) visible += 1;
    }

    count.textContent = `${done} / ${rows.length}`;
    section.hidden = visible === 0;
    visibleRows += visible;
  }
  emptyState.hidden = visibleRows !== 0;
}

function toggleVerse(entry: RenderedRow): void {
  const { ref, row, checkbox } = entry;
  const moveFocus = document.activeElement === checkbox;
  if (checkbox.checked) memorized.add(ref);
  else memorized.delete(ref);

  if (canSave) {
    try {
      saveProgress(window.localStorage, memorized);
      storageWarning.hidden = true;
    } catch {
      warnStorage("Progress could not be saved to this browser. It may be lost when you reload.");
    }
  }

  updateProgress();
  updateVisibility();

  if (moveFocus && row.hidden) {
    const rows = renderedGroups.flatMap((group) => group.rows);
    const index = rows.indexOf(entry);
    const next = rows.slice(index + 1).find((candidate) => !candidate.row.hidden);
    const previous = rows.slice(0, index).reverse().find((candidate) => !candidate.row.hidden);
    (next?.checkbox ?? previous?.checkbox ?? remainingOnly).focus();
  }
}

function renderSet(): void {
  const set = sets[activeSet];
  title.textContent = set.title;
  description.textContent = set.description;
  for (const id of ["bhakti", "starter"] as const) {
    setButtons[id].setAttribute("aria-pressed", String(id === activeSet));
  }
  reviewToggle.hidden = activeSet !== "bhakti";
  reviewToggle.setAttribute("aria-pressed", String(reviewMode));

  const groups = reviewMode ? [unitSevenReview] : set.groups;
  renderedGroups = groups.map(({ title: groupTitle, note, verses }) => {
    const section = document.createElement("section");
    section.className = "verse-group";
    const header = document.createElement("div");
    header.className = "group-header";
    const heading = document.createElement("h3");
    heading.textContent = groupTitle;
    const count = document.createElement("span");
    count.className = "group-count";
    header.append(heading, count);
    section.append(header);
    if (note) {
      const paragraph = document.createElement("p");
      paragraph.className = "group-note";
      paragraph.textContent = note;
      section.append(paragraph);
    }

    const list = document.createElement("ul");
    list.className = "verse-list";
    list.setAttribute("role", "list");
    const rows = verses.map(({ ref, url }) => {
      const row = document.createElement("li");
      row.className = "verse-row";
      const label = document.createElement("label");
      label.className = "verse-label";
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = memorized.has(ref);
      checkbox.setAttribute("aria-label", `Verse ${ref} memorized`);
      const text = document.createElement("span");
      text.textContent = `BG ${ref}`;
      label.append(checkbox, text);

      const link = document.createElement("a");
      link.className = "verse-link";
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Open on Vedabase";
      link.setAttribute("aria-label", `Open on Vedabase: BG ${ref} (new tab)`);
      row.append(label, link);
      list.append(row);

      const entry = { ref, row, checkbox };
      checkbox.addEventListener("change", () => toggleVerse(entry));
      return entry;
    });

    section.append(list);
    return { section, count, rows };
  });

  verseGroups.replaceChildren(...renderedGroups.map(({ section }) => section));
  updateProgress();
  updateVisibility();
}

for (const id of ["bhakti", "starter"] as const) {
  setButtons[id].addEventListener("click", () => {
    if (id === activeSet) return;
    activeSet = id;
    reviewMode = false;
    renderSet();
  });
}

remainingOnly.addEventListener("change", updateVisibility);
reviewToggle.addEventListener("click", () => {
  reviewMode = !reviewMode;
  renderSet();
});

renderSet();
