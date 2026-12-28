import { courseIds, courses, type CourseId, type Verse } from "./catalog.ts";
import { loadProgress, saveProgress } from "./progress.ts";
import { firstVerseLine, loadVersePreview } from "./verse-preview.ts";
import { isReferenceQuery, matchesVerseLabel, searchVerseText } from "./verse-search.ts";

function requireElement<T extends HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing checklist element: ${selector}`);
  return element;
}

const themeToggle = requireElement<HTMLButtonElement>("#theme-toggle");
const coursePicker = requireElement(".course-picker");
const courseButtons: Record<CourseId, HTMLButtonElement> = {
  sastri: requireElement<HTMLButtonElement>("#course-sastri"),
  vaibhav: requireElement<HTMLButtonElement>("#course-vaibhav"),
  ratnavali: requireElement<HTMLButtonElement>("#course-ratnavali"),
  ratnavali2: requireElement<HTMLButtonElement>("#course-ratnavali-2"),
};
const courseTitle = requireElement("#set-title");
const courseDescription = requireElement("#set-description");
const progressBar = requireElement<HTMLProgressElement>("#progress-bar");
const progressCount = requireElement("#progress-count");
const remainingOnly = requireElement<HTMLInputElement>("#remaining-only");
const searchForm = requireElement<HTMLFormElement>("#verse-search");
const searchInput = requireElement<HTMLInputElement>("#verse-query");
const clearSearch = requireElement<HTMLButtonElement>("#clear-search");
const searchStatus = requireElement("#search-status");
const randomVerse = requireElement<HTMLButtonElement>("#random-verse");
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
const previewWordMeanings = requireElement<HTMLDetailsElement>("#preview-word-meanings");
const previewGlossary = requireElement("#preview-glossary");
const previewLinks = requireElement("#preview-links");
const previewSource = requireElement<HTMLAnchorElement>("#preview-source");
const previewRevised = requireElement<HTMLAnchorElement>("#preview-revised");
const practiceStep = requireElement("#practice-step");
const practiceWarning = requireElement("#practice-storage-warning");
const practiceActions = requireElement("#practice-actions");
const practiceReveal = requireElement<HTMLButtonElement>("#practice-reveal");
const practiceMemorized = requireElement<HTMLButtonElement>("#practice-memorized");
const practiceRetry = requireElement<HTMLButtonElement>("#practice-retry");
let previewRequest = 0;

type PreviewableVerse = Verse & { previewRef: string };
let practice: { groupTitle: string; queue: PreviewableVerse[]; total: number } | undefined;

let activeCourse: CourseId = "sastri";
let memorized = new Set<string>();
let canSave = true;
let searchMatches: Set<string> | undefined;
let activeSearch: AbortController | undefined;

const themeKey = "geetcode:theme";
let theme: "light" | "dark" = "dark";
try {
  const savedTheme = window.localStorage.getItem(themeKey);
  if (savedTheme === "light" || savedTheme === "dark") theme = savedTheme;
  else if (savedTheme !== null) console.warn("Unrecognized GeetCode theme preference.");
} catch {
  console.warn("Theme preference could not be read from this browser.");
}

function renderTheme(): void {
  document.documentElement.dataset.theme = theme;
  const next = theme === "dark" ? "Light" : "Dark";
  themeToggle.textContent = `${next} mode`;
  themeToggle.setAttribute("aria-label", `Switch to ${next.toLowerCase()} mode`);
}

themeToggle.addEventListener("click", () => {
  theme = theme === "dark" ? "light" : "dark";
  renderTheme();
  try {
    window.localStorage.setItem(themeKey, theme);
  } catch {
    console.warn("Theme preference could not be saved to this browser.");
  }
});
renderTheme();
themeToggle.hidden = false;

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
  label: string;
  row: HTMLLIElement;
  checkbox: HTMLInputElement;
}

interface RenderedGroup {
  section: HTMLElement;
  button: HTMLButtonElement;
  count: HTMLElement;
  rows: RenderedRow[];
  practiceButton: HTMLButtonElement;
  practiceVerses: readonly PreviewableVerse[];
  open: () => void;
}

let renderedGroups: RenderedGroup[] = [];
const expandedGroups = new Map<string, boolean>();

function updateProgress(): void {
  const verses = courses[activeCourse].groups.flatMap((group) => group.verses);
  const done = verses.filter(({ ref }) => memorized.has(ref)).length;
  progressBar.max = verses.length;
  progressBar.value = done;
  progressCount.textContent = `${done} of ${verses.length} memorized`;
}

function passesRemainingFilter(ref: string): boolean {
  return !remainingOnly.checked || !memorized.has(ref);
}

function updateVisibility(): void {
  let visibleRows = 0;
  for (const { section, count, rows, practiceButton, practiceVerses } of renderedGroups) {
    let done = 0;
    let visible = 0;
    for (const { ref, row, checkbox } of rows) {
      const isDone = memorized.has(ref);
      if (isDone) done += 1;
      checkbox.checked = isDone;
      row.hidden = !passesRemainingFilter(ref) || (searchMatches !== undefined && !searchMatches.has(ref));
      if (!row.hidden) visible += 1;
    }

    count.textContent = `${done} / ${rows.length}`;
    practiceButton.hidden = !practiceVerses.some(({ ref }) => passesRemainingFilter(ref));
    section.hidden = visible === 0;
    visibleRows += visible;
  }
  emptyState.hidden = visibleRows !== 0 || activeSearch !== undefined;
  emptyState.textContent = searchMatches
    ? "No verses match the current filters."
    : "All entries are memorized. Turn off Show remaining to see them again.";
  randomVerse.disabled = visibleRows === 0 || activeSearch !== undefined;
}

function announceSearch(message: string): void {
  searchStatus.textContent = message;
  searchStatus.hidden = message.length === 0;
}

function clearVerseSearch(): void {
  activeSearch?.abort();
  activeSearch = undefined;
  searchMatches = undefined;
  clearSearch.hidden = searchInput.value.length === 0;
  announceSearch("");
  updateVisibility();
}

function showSearchMatches(): void {
  updateVisibility();
  for (const group of renderedGroups) {
    if (!group.section.hidden) group.open();
  }
}

async function submitVerseSearch(): Promise<void> {
  clearVerseSearch();
  const query = searchInput.value.trim();
  if (!query) return;
  const verses = courses[activeCourse].groups.flatMap(({ verses }) => verses);
  const matches = new Set(verses.filter((verse) => matchesVerseLabel(verse, query)).map(({ ref }) => ref));
  searchMatches = matches;

  if (isReferenceQuery(query)) {
    showSearchMatches();
    announceSearch(`${matches.size} ${matches.size === 1 ? "reference match" : "reference matches"} in this list.`);
    return;
  }

  const request = new AbortController();
  activeSearch = request;
  announceSearch("Searching Vedabase for verse text...");
  updateVisibility();
  try {
    const result = await searchVerseText(query, verses, request.signal);
    if (request.signal.aborted) return;
    activeSearch = undefined;
    for (const ref of result.matches) matches.add(ref);
    showSearchMatches();
    announceSearch(`${matches.size} ${matches.size === 1 ? "match" : "matches"} in this list.${result.incomplete ? " Text results are partial. Try a more specific query or search by reference." : ""}`);
  } catch {
    if (request.signal.aborted) return;
    activeSearch = undefined;
    showSearchMatches();
    announceSearch("Vedabase text search failed. Showing reference and title matches only. Try Search again.");
  }
}

function setVerseMemorized(ref: string, checked: boolean): void {
  if (checked) memorized.add(ref);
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
}

function toggleVerse(entry: RenderedRow): void {
  const { ref, row, checkbox } = entry;
  const moveFocus = document.activeElement === checkbox;
  setVerseMemorized(ref, checkbox.checked);

  if (moveFocus && row.hidden) {
    const rows = renderedGroups.flatMap((group) => group.rows);
    const index = rows.indexOf(entry);
    const isVisible = ({ row }: RenderedRow) => !row.closest("[hidden]");
    const next = rows.slice(index + 1).find(isVisible);
    const previous = rows.slice(0, index).reverse().find(isVisible);
    const firstVisibleGroup = renderedGroups.find(({ section }) => !section.hidden);
    (next?.checkbox ?? previous?.checkbox ?? firstVisibleGroup?.button ?? remainingOnly).focus();
  }
}

function setPreviewVerse(label: string, url: string, revisedUrl?: string): void {
  previewTitle.textContent = label;
  previewEdition.textContent = revisedUrl ? "Original 1972 edition \u00b7 Vedabase.cc" : "Original edition \u00b7 Vedabase.cc";
  previewSource.href = url;
  previewRevised.hidden = !revisedUrl;
  if (revisedUrl) previewRevised.href = revisedUrl;
  else previewRevised.removeAttribute("href");
}

async function revealPreview(ref: string): Promise<void> {
  const request = ++previewRequest;
  const isCurrent = () => previewDialog.open && request === previewRequest;
  const isPractice = practice !== undefined;
  if (isPractice) practiceReveal.disabled = true;
  previewEdition.hidden = false;
  previewLinks.hidden = false;
  previewContent.hidden = true;
  previewWordMeanings.open = false;
  previewStatus.textContent = "Loading verse\u2026";

  try {
    const preview = await loadVersePreview(ref);
    if (!isCurrent()) return;
    // SECURITY_NOTE: Render external text as text, never as HTML.
    previewDevanagari.textContent = preview.devanagari;
    previewTransliteration.textContent = preview.transliteration;
    previewTranslation.textContent = preview.translation;
    previewGlossary.replaceChildren(...preview.wordMeanings.map(({ term, meaning }) => {
      const pair = document.createElement("div");
      const word = document.createElement("dt");
      word.lang = "sa-Latn";
      word.textContent = term;
      const gloss = document.createElement("dd");
      gloss.textContent = meaning;
      pair.append(word, gloss);
      return pair;
    }));
    previewWordMeanings.hidden = preview.wordMeanings.length === 0;
    previewContent.hidden = false;
    previewStatus.textContent = "Verse preview ready.";
    if (isPractice) {
      practiceReveal.hidden = true;
      practiceMemorized.hidden = false;
      practiceRetry.hidden = false;
      practiceMemorized.focus();
    }
  } catch {
    if (isCurrent()) {
      previewStatus.textContent = isPractice
        ? "Could not load the verse. Select Reveal to retry or use a source link below."
        : "Could not load the preview. Use a source link below, or close and try again.";
    }
  } finally {
    if (isPractice && isCurrent()) {
      practiceReveal.disabled = false;
      if (!practiceReveal.hidden && document.activeElement === document.body) practiceReveal.focus();
    }
  }
}

function showVersePreview(ref: string, label: string, url: string, revisedUrl?: string): void {
  practice = undefined;
  practiceStep.hidden = true;
  practiceWarning.hidden = true;
  practiceActions.hidden = true;
  previewDialog.setAttribute("aria-describedby", "preview-edition");
  setPreviewVerse(label, url, revisedUrl);
  previewDialog.showModal();
  void revealPreview(ref);
}

function renderPracticeCard(): void {
  if (!practice) return;
  previewRequest += 1;
  const verse = practice.queue[0];
  practiceStep.textContent = verse ? `${practice.groupTitle} \u00b7 ${practice.queue.length} left` : practice.groupTitle;
  previewContent.hidden = true;
  previewEdition.hidden = true;
  previewLinks.hidden = true;
  practiceReveal.hidden = !verse;
  practiceReveal.disabled = false;
  practiceMemorized.hidden = true;
  practiceRetry.hidden = true;

  if (verse) {
    setPreviewVerse(verse.label, verse.url, verse.revisedUrl);
    previewStatus.textContent = "Recite from memory, then reveal to check.";
    practiceReveal.focus();
  } else {
    previewTitle.textContent = "Practice complete";
    previewStatus.textContent = `Marked ${practice.total} ${practice.total === 1 ? "entry" : "entries"} memorized.`;
    previewClose.focus();
  }
}

function startPractice(groupTitle: string, queue: PreviewableVerse[]): void {
  if (queue.length === 0) throw new Error("Cannot practice a section without previewable entries.");
  practice = { groupTitle, queue, total: queue.length };
  practiceStep.hidden = false;
  practiceWarning.hidden = true;
  practiceActions.hidden = false;
  previewDialog.setAttribute("aria-describedby", "practice-step preview-status");
  renderPracticeCard();
  previewDialog.showModal();
  practiceReveal.focus();
}

function advancePractice(marked: boolean): void {
  if (!practice || !previewDialog.open) return;
  const verse = practice.queue.shift();
  if (!verse) return;

  if (marked) {
    setVerseMemorized(verse.ref, true);
    practiceWarning.textContent = storageWarning.textContent;
    practiceWarning.hidden = storageWarning.hidden;
  } else {
    practice.queue.push(verse);
  }
  renderPracticeCard();
}

const verseCues = new Map<Element, { ref: string; text: HTMLElement }>();
const visibleCues = new Set<Element>();
let loadingCues = 0;
const cueObserver = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    if (isIntersecting && verseCues.has(target)) visibleCues.add(target);
    else visibleCues.delete(target);
  }
  loadVisibleCues();
});

function loadVisibleCues(): void {
  for (const row of visibleCues) {
    if (loadingCues >= 4) break;
    visibleCues.delete(row);
    const cue = verseCues.get(row);
    if (!cue || !row.isConnected || row.closest("[hidden]")) continue;
    cueObserver.unobserve(row);
    verseCues.delete(row);
    loadingCues += 1;
    void loadVersePreview(cue.ref).then(({ transliteration }) => {
      cue.text.textContent = firstVerseLine(transliteration);
    }, () => {
      cue.text.removeAttribute("lang");
      cue.text.textContent = "Opening line unavailable";
    }).finally(() => {
      loadingCues -= 1;
      loadVisibleCues();
    });
  }
}

function renderChecklist(): void {
  cueObserver.disconnect();
  cueObserver.takeRecords();
  verseCues.clear();
  visibleCues.clear();
  const { title, description, groups } = courses[activeCourse];
  courseTitle.textContent = title;
  courseDescription.textContent = description;
  for (const id of courseIds) {
    courseButtons[id].setAttribute("aria-pressed", String(id === activeCourse));
  }
  renderedGroups = groups.map(({ title: groupTitle, note, verses }, index) => {
    const section = document.createElement("section");
    section.className = "verse-group";
    const heading = document.createElement("h3");
    heading.className = "group-heading";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "group-toggle";
    const name = document.createElement("span");
    name.textContent = groupTitle;
    const count = document.createElement("span");
    count.className = "group-count";
    button.append(name, count);
    heading.append(button);

    const panel = document.createElement("div");
    panel.id = `group-${activeCourse}-sections-${index}`;
    button.setAttribute("aria-controls", panel.id);
    let expanded = expandedGroups.get(panel.id) ?? index === 0;
    function updateExpansion(): void {
      button.setAttribute("aria-expanded", String(expanded));
      panel.hidden = !expanded;
    }
    function open(): void {
      if (expanded) return;
      expanded = true;
      expandedGroups.set(panel.id, true);
      updateExpansion();
    }
    updateExpansion();
    button.addEventListener("click", () => {
      expanded = !expanded;
      expandedGroups.set(panel.id, expanded);
      updateExpansion();
    });

    if (note) {
      const paragraph = document.createElement("p");
      paragraph.className = "group-note";
      paragraph.textContent = note;
      panel.append(paragraph);
    }

    const practiceVerses = verses.filter((verse): verse is PreviewableVerse => verse.previewRef !== undefined);
    const practiceButton = document.createElement("button");
    practiceButton.type = "button";
    practiceButton.className = "review-button practice-start";
    practiceButton.textContent = "Practice this section";
    practiceButton.setAttribute("aria-haspopup", "dialog");
    practiceButton.addEventListener("click", () => {
      startPractice(groupTitle, practiceVerses.filter(({ ref }) => passesRemainingFilter(ref)));
    });

    const list = document.createElement("ul");
    list.className = "verse-list";
    list.setAttribute("role", "list");
    const rows = verses.map(({ ref, label: verseLabel, url, previewRef, revisedUrl, inPurport }) => {
      const row = document.createElement("li");
      row.className = "verse-row";
      const label = document.createElement("label");
      label.className = "verse-label";
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.setAttribute("aria-label", `Verse ${revisedUrl ? ref : verseLabel} memorized`);
      const text = document.createElement("span");
      text.append(verseLabel);
      label.append(checkbox, text);
      if (previewRef) {
        const cue = document.createElement("span");
        cue.className = "verse-cue";
        cue.lang = "sa-Latn";
        cue.id = `${panel.id}-cue-${ref.replaceAll("/", "-")}`;
        text.append(" ", cue);
        checkbox.setAttribute("aria-describedby", cue.id);
        verseCues.set(row, { ref: previewRef, text: cue });
      }

      const link = document.createElement("a");
      link.className = "verse-link";
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      const linkLabel = inPurport ? "Open purport on Vedabase" : "Open on Vedabase";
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
        preview.addEventListener("click", () => showVersePreview(previewRef, verseLabel, url, revisedUrl));
        actions.append(preview, link);
        row.append(label, actions);
      } else {
        row.append(label, link);
      }
      list.append(row);

      const entry = { ref, label: verseLabel, row, checkbox };
      checkbox.addEventListener("change", () => toggleVerse(entry));
      return entry;
    });

    panel.append(practiceButton, list);
    section.append(heading, panel);
    return { section, button, count, rows, practiceButton, practiceVerses, open };
  });

  verseGroups.replaceChildren(...renderedGroups.map(({ section }) => section));
  updateProgress();
  updateVisibility();
  for (const row of verseCues.keys()) cueObserver.observe(row);
}

remainingOnly.addEventListener("change", updateVisibility);
searchInput.addEventListener("input", clearVerseSearch);
clearSearch.addEventListener("click", () => {
  searchInput.value = "";
  clearVerseSearch();
  searchInput.focus();
});
searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  void submitVerseSearch();
});
randomVerse.addEventListener("click", () => {
  const eligible = renderedGroups.flatMap((group) =>
    group.rows.filter(({ row }) => !row.hidden).map((entry) => ({ group, entry }))
  );
  const pick = eligible[Math.floor(Math.random() * eligible.length)];
  if (!pick) return;
  pick.group.open();
  pick.entry.checkbox.focus();
  if (!searchMatches) announceSearch(`Picked ${pick.entry.label}.`);
});
previewClose.addEventListener("click", () => previewDialog.close());
practiceReveal.addEventListener("click", () => {
  const verse = practice?.queue[0];
  if (verse) void revealPreview(verse.previewRef);
});
practiceMemorized.addEventListener("click", () => advancePractice(true));
practiceRetry.addEventListener("click", () => advancePractice(false));
for (const id of courseIds) {
  courseButtons[id].addEventListener("click", () => {
    if (id === activeCourse) return;
    searchInput.value = "";
    clearVerseSearch();
    activeCourse = id;
    renderChecklist();
  });
}

renderChecklist();
coursePicker.hidden = false;
