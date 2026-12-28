import { setIds, sets } from "./catalog.ts";
import type { SetId } from "./catalog.ts";
import { loadProgress, saveProgress } from "./progress.ts";
import { loadVersePreview } from "./verse-preview.ts";

function requireElement<T extends HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing checklist element: ${selector}`);
  return element;
}

const setButtons = {
  bhakti: requireElement<HTMLButtonElement>("#bhakti-set"),
  full: requireElement<HTMLButtonElement>("#full-set"),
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
const previewDialog = requireElement<HTMLDialogElement>("#verse-preview");
const previewClose = requireElement<HTMLButtonElement>("#preview-close");
const previewTitle = requireElement("#preview-title");
const previewEdition = requireElement("#preview-edition");
const previewStatus = requireElement("#preview-status");
const previewContent = requireElement("#preview-content");
const previewDevanagari = requireElement("#preview-devanagari");
const previewTransliteration = requireElement("#preview-transliteration");
const previewTranslation = requireElement("#preview-translation");
const previewSource = requireElement<HTMLAnchorElement>("#preview-source");
const previewRevised = requireElement<HTMLAnchorElement>("#preview-revised");
let previewRequest = 0;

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

async function showVersePreview(
  ref: string,
  label: string,
  url: string,
  revisedUrl?: string,
): Promise<void> {
  const request = ++previewRequest;
  const isCurrent = () => previewDialog.open && request === previewRequest;
  previewTitle.textContent = label;
  previewEdition.textContent = revisedUrl ? "Original 1972 edition \u00b7 Vedabase.cc" : "Original edition \u00b7 Vedabase.cc";
  previewSource.href = url;
  previewRevised.hidden = !revisedUrl;
  if (revisedUrl) previewRevised.href = revisedUrl;
  else previewRevised.removeAttribute("href");
  previewContent.hidden = true;
  previewStatus.textContent = "Loading verse\u2026";
  previewDialog.showModal();

  try {
    const preview = await loadVersePreview(ref);
    if (!isCurrent()) return;
    // SECURITY_NOTE: Render external text as text, never as HTML.
    previewDevanagari.textContent = preview.devanagari;
    previewTransliteration.textContent = preview.transliteration;
    previewTranslation.textContent = preview.translation;
    previewContent.hidden = false;
    previewStatus.textContent = "Verse preview ready.";
  } catch {
    if (isCurrent()) {
      previewStatus.textContent = "Could not load the preview. Use a source link below, or close and try again.";
    }
  }
}

function renderSet(): void {
  const set = sets[activeSet];
  title.textContent = set.title;
  description.textContent = set.description;
  for (const id of setIds) {
    setButtons[id].setAttribute("aria-pressed", String(id === activeSet));
  }
  reviewToggle.hidden = !set.review;
  reviewToggle.textContent = set.reviewLabel ?? "";
  reviewToggle.setAttribute("aria-pressed", String(reviewMode));

  const groups = reviewMode && set.review ? [set.review] : set.groups;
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
    const rows = verses.map(({ ref, label: verseLabel, url, previewRef, revisedUrl }) => {
      const row = document.createElement("li");
      row.className = "verse-row";
      const label = document.createElement("label");
      label.className = "verse-label";
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = memorized.has(ref);
      checkbox.setAttribute("aria-label", `Verse ${revisedUrl ? ref : verseLabel} memorized`);
      const text = document.createElement("span");
      text.textContent = verseLabel;
      label.append(checkbox, text);

      const link = document.createElement("a");
      link.className = "verse-link";
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      const linkLabel = previewRef ? "Open on Vedabase" : "Open book on Vedabase";
      link.textContent = linkLabel;
      link.setAttribute("aria-label", `${linkLabel}: ${verseLabel} (new tab)`);
      if (previewRef) {
        const actions = document.createElement("div");
        actions.className = "verse-actions";
        const preview = document.createElement("button");
        preview.type = "button";
        preview.className = "review-button";
        preview.textContent = "Preview";
        preview.setAttribute("aria-label", `Preview ${verseLabel}`);
        preview.setAttribute("aria-haspopup", "dialog");
        preview.addEventListener("click", () => void showVersePreview(previewRef, verseLabel, url, revisedUrl));
        actions.append(preview, link);
        row.append(label, actions);
      } else {
        row.append(label, link);
      }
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

for (const id of setIds) {
  setButtons[id].addEventListener("click", () => {
    if (id === activeSet) return;
    activeSet = id;
    reviewMode = false;
    renderSet();
  });
}

remainingOnly.addEventListener("change", updateVisibility);
previewClose.addEventListener("click", () => previewDialog.close());
reviewToggle.addEventListener("click", () => {
  reviewMode = !reviewMode;
  renderSet();
});

renderSet();
