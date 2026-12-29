import { audioUrl, courseIds, courses, type CourseId, type Verse } from "./catalog.ts";
import { loadProgress, loadSavedVerses, saveProgress, saveSavedVerses } from "./progress.ts";
import { dayKey, isReviewDue, loadReviews, saveReviews, scheduleReview, type ReviewEntry } from "./review.ts";
import { dueSummary, loadStats, mostForgotten, saveStats, weeklyMemorized, type Stats } from "./stats.ts";
import { firstVerseLine, isVerseStored, loadVersePreview, peekVersePreview } from "./verse-preview.ts";
import { prefetchVerses } from "./verse-prefetch.ts";
import { isReferenceQuery, matchesVerseLabel, matchesVerseText, searchVerseText } from "./verse-search.ts";
import { loadViewState, saveViewState } from "./view-state.ts";

function requireElement<T extends HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing checklist element: ${selector}`);
  return element;
}

function actionIcon(pathData: string): SVGSVGElement {
  const namespace = "http://www.w3.org/2000/svg";
  const icon = document.createElementNS(namespace, "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");
  icon.setAttribute("focusable", "false");
  icon.setAttribute("fill", "none");
  icon.setAttribute("stroke", "currentColor");
  icon.setAttribute("stroke-width", "2");
  icon.setAttribute("stroke-linecap", "round");
  icon.setAttribute("stroke-linejoin", "round");
  const path = document.createElementNS(namespace, "path");
  path.setAttribute("d", pathData);
  icon.append(path);
  return icon;
}

const themeToggle = requireElement<HTMLButtonElement>("#theme-toggle");
const coursePicker = requireElement(".course-picker");
const courseButtons: Record<CourseId, HTMLButtonElement> = {
  sastri: requireElement<HTMLButtonElement>("#course-sastri"),
  vaibhav: requireElement<HTMLButtonElement>("#course-vaibhav"),
  vedanta: requireElement<HTMLButtonElement>("#course-vedanta"),
  ratnavali: requireElement<HTMLButtonElement>("#course-ratnavali"),
  ratnavali2: requireElement<HTMLButtonElement>("#course-ratnavali-2"),
};
const courseTitle = requireElement("#set-title");
const courseDescription = requireElement("#set-description");
const progressBar = requireElement<HTMLProgressElement>("#progress-bar");
const progressCount = requireElement("#progress-count");
const reviewDueButton = requireElement<HTMLButtonElement>("#review-due");
const remainingOnly = requireElement<HTMLInputElement>("#remaining-only");
const savedOnly = requireElement<HTMLInputElement>("#saved-only");
const searchForm = requireElement<HTMLFormElement>("#verse-search");
const searchInput = requireElement<HTMLInputElement>("#verse-query");
const clearSearch = requireElement<HTMLButtonElement>("#clear-search");
const searchStatus = requireElement("#search-status");
const toggleVerseCues = requireElement<HTMLButtonElement>("#toggle-verse-cues");
const verseGroups = requireElement("#verse-groups");
const emptyState = requireElement("#empty-state");
const storageWarning = requireElement("#storage-warning");
const savedWarning = requireElement("#saved-warning");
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
const practiceStep = requireElement("#practice-step");
const practiceWarning = requireElement("#practice-storage-warning");
const practiceActions = requireElement("#practice-actions");
const practiceReveal = requireElement<HTMLButtonElement>("#practice-reveal");
const practiceHint = requireElement("#practice-hint");
const practiceHintButton = requireElement<HTMLButtonElement>("#practice-hint-button");
const practiceMemorized = requireElement<HTMLButtonElement>("#practice-memorized");
const practiceRetry = requireElement<HTMLButtonElement>("#practice-retry");
const practiceKeys = requireElement("#practice-keys");
const practiceProgress = requireElement<HTMLProgressElement>("#practice-progress");
const previewListen = requireElement<HTMLButtonElement>("#preview-listen");
const previewAudio = requireElement<HTMLAudioElement>("#preview-audio");
const toast = requireElement("#toast");
const toastText = requireElement("#toast-text");
const toastUndo = requireElement<HTMLButtonElement>("#toast-undo");
const insights = requireElement(".insights");
const heatmap = requireElement("#heatmap");
const statsWeek = requireElement("#stats-week");
const statsDue = requireElement("#stats-due");
const statsUpcoming = requireElement("#stats-upcoming");
const statsWeeks = requireElement("#stats-weeks");
const statsForgotten = requireElement("#stats-forgotten");
const statsForgottenEmpty = requireElement("#stats-forgotten-empty");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let previewRequest = 0;

type PreviewableVerse = Verse & { previewRef: string };
let practice: {
  groupTitle: string;
  queue: PreviewableVerse[];
  total: number;
  done: number;
  review: boolean;
  lapsed: Set<string>;
} | undefined;

let activeCourse: CourseId = "sastri";
let memorized = new Set<string>();
let canSave = true;
let savedVerses = new Set<string>();
let canSaveBookmarks = true;
let reviews = new Map<string, ReviewEntry>();
let canSaveReviews = true;
let stats: Stats = { memorizedOn: new Map(), lapses: new Map() };
let canSaveStats = true;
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

const sunIcon = "M12 3v2 M12 19v2 M3 12h2 M19 12h2 M5.6 5.6 7 7 M17 17l1.4 1.4 M5.6 18.4 7 17 M17 7l1.4-1.4 M16 12a4 4 0 1 0-8 0 4 4 0 1 0 8 0Z";
const moonIcon = "M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z";

function renderTheme(): void {
  document.documentElement.dataset.theme = theme;
  const next = theme === "dark" ? "light" : "dark";
  const label = `Switch to ${next} mode`;
  themeToggle.replaceChildren(actionIcon(next === "light" ? sunIcon : moonIcon));
  themeToggle.title = label;
  themeToggle.setAttribute("aria-label", label);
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

function warnStorage(warning: HTMLElement, message: string): void {
  warning.hidden = false;
  warning.textContent = message;
}

try {
  memorized = loadProgress(window.localStorage);
} catch {
  canSave = false;
  warnStorage(storageWarning, "Saved progress could not be read. Changes will last only until you leave or reload.");
}

try {
  savedVerses = loadSavedVerses(window.localStorage);
} catch {
  canSaveBookmarks = false;
  warnStorage(savedWarning, "Bookmarks could not be read. Changes will last only until you leave or reload.");
}

try {
  reviews = loadReviews(window.localStorage);
} catch {
  canSaveReviews = false;
}

function persistReviews(): void {
  if (!canSaveReviews) return;
  try {
    saveReviews(window.localStorage, reviews);
  } catch {
    // Review dates are optional; due verses fall back to "due now" after reload.
  }
}

try {
  stats = loadStats(window.localStorage);
} catch {
  canSaveStats = false;
}

function persistStats(): void {
  if (!canSaveStats) return;
  try {
    saveStats(window.localStorage, stats);
  } catch {
    // Stats are optional; the checklist works without them.
  }
}

function dueVerses(): PreviewableVerse[] {
  const today = dayKey(new Date());
  return courses[activeCourse].groups.flatMap(({ verses }) => verses)
    .filter((verse): verse is PreviewableVerse =>
      verse.previewRef !== undefined && memorized.has(verse.ref) && isReviewDue(reviews, verse.ref, today));
}

interface RenderedRow {
  ref: string;
  name: string;
  row: HTMLLIElement;
  checkbox: HTMLInputElement;
  saveButton: HTMLButtonElement;
  cue: HTMLSpanElement | undefined;
  dueBadge: HTMLSpanElement | undefined;
}

interface RenderedGroup {
  title: string;
  section: HTMLElement;
  button: HTMLButtonElement;
  count: HTMLElement;
  progress: HTMLProgressElement;
  rows: RenderedRow[];
  practiceButton: HTMLButtonElement;
  previewableVerses: readonly PreviewableVerse[];
  open: () => void;
  restore: () => void;
}

let renderedGroups: RenderedGroup[] = [];
let heatCells = new Map<string, HTMLSpanElement>();
const expandedGroups = new Map<string, boolean>();

function updateProgress(): void {
  const verses = courses[activeCourse].groups.flatMap((group) => group.verses);
  const done = verses.filter(({ ref }) => memorized.has(ref)).length;
  progressBar.max = verses.length;
  progressBar.value = done;
  progressCount.textContent = `${done} of ${verses.length} memorized`;
}

function passesReviewFilters(ref: string): boolean {
  return (!remainingOnly.checked || !memorized.has(ref)) && (!savedOnly.checked || savedVerses.has(ref));
}

function passesChecklistFilters(ref: string): boolean {
  return passesReviewFilters(ref) && (searchMatches === undefined || searchMatches.has(ref));
}

function updateVisibility(): void {
  let visibleRows = 0;
  const today = dayKey(new Date());
  for (const { section, count, progress, rows, practiceButton, previewableVerses } of renderedGroups) {
    let done = 0;
    let visible = 0;
    for (const { ref, row, checkbox, saveButton, dueBadge } of rows) {
      const isDone = memorized.has(ref);
      const isSaved = savedVerses.has(ref);
      if (isDone) done += 1;
      checkbox.checked = isDone;
      if (dueBadge) dueBadge.hidden = !isDone || !isReviewDue(reviews, ref, today);
      saveButton.setAttribute("aria-pressed", String(isSaved));
      saveButton.title = isSaved ? "Remove bookmark" : "Save for review";
      row.hidden = !passesChecklistFilters(ref);
      if (!row.hidden) visible += 1;
    }

    count.textContent = `${done} / ${rows.length}`;
    progress.value = done;
    section.classList.toggle("complete", done === rows.length);
    practiceButton.hidden = !previewableVerses.some(({ ref }) => passesReviewFilters(ref));
    section.hidden = visible === 0;
    visibleRows += visible;
  }
  emptyState.hidden = visibleRows !== 0 || activeSearch !== undefined;
  const due = dueVerses().length;
  reviewDueButton.hidden = due === 0;
  reviewDueButton.textContent = `Review ${due} due`;
  emptyState.textContent = savedOnly.checked
    ? "No saved verses match the current filters. Turn off Saved only to see other verses."
    : searchMatches
      ? "No verses match the current filters."
      : "All entries are memorized. Turn off Show remaining to see them again.";
  renderInsights();
}

function renderInsights(): void {
  const today = dayKey(new Date());
  const verses = courses[activeCourse].groups.flatMap(({ verses }) => verses);
  const refs = verses.map(({ ref }) => ref);
  const done = refs.filter((ref) => memorized.has(ref));
  let due = 0;
  for (const { ref, label } of verses) {
    const cell = heatCells.get(ref);
    if (!cell) continue;
    const isDone = memorized.has(ref);
    const isDue = isDone && isReviewDue(reviews, ref, today);
    if (isDue) due += 1;
    cell.className = `heat-cell${isDone ? " done" : ""}${isDue ? " due" : ""}${savedVerses.has(ref) ? " saved" : ""}`;
    cell.title = `${label}: ${isDue ? "due for review" : isDone ? "memorized" : "not memorized"}`;
  }
  heatmap.setAttribute("aria-label",
    `Course map: ${done.length} of ${refs.length} memorized, ${due} due for review, ${refs.length - done.length} remaining.`);

  const weekly = weeklyMemorized(stats, refs, today);
  statsWeek.textContent = String(weekly.at(-1) ?? 0);
  const { now, upcoming } = dueSummary(reviews, done, today);
  statsDue.textContent = String(now);
  statsUpcoming.textContent = String(upcoming);
  const peak = Math.max(1, ...weekly);
  statsWeeks.replaceChildren(...weekly.map((count, index) => {
    const item = document.createElement("li");
    const weeksAgo = weekly.length - 1 - index;
    const name = weeksAgo === 0 ? "This week" : weeksAgo === 1 ? "Last week" : `${weeksAgo} weeks ago`;
    const bar = document.createElement("span");
    bar.className = "stats-bar";
    bar.setAttribute("aria-hidden", "true");
    bar.style.height = `${(count / peak) * 4}rem`;
    const text = document.createElement("span");
    text.className = "stats-bar-label";
    text.textContent = `${name}: ${count}`;
    item.append(bar, text);
    return item;
  }));
  const forgotten = mostForgotten(stats, refs);
  const labels = new Map(verses.map(({ ref, label }) => [ref, label]));
  statsForgotten.replaceChildren(...forgotten.map(({ ref, count }) => {
    const item = document.createElement("li");
    item.textContent = `${labels.get(ref) ?? ref} \u2014 ${count}\u00d7`;
    return item;
  }));
  statsForgotten.hidden = forgotten.length === 0;
  statsForgottenEmpty.hidden = forgotten.length > 0;
}

function renderHeatmap(): void {
  heatCells = new Map();
  heatmap.replaceChildren(...courses[activeCourse].groups.map(({ verses }) => {
    const group = document.createElement("span");
    group.className = "heat-group";
    for (const { ref } of verses) {
      const cell = document.createElement("span");
      cell.dataset.ref = ref;
      heatCells.set(ref, cell);
      group.append(cell);
    }
    return group;
  }));
}

function announceSearch(message: string): void {
  searchStatus.textContent = message;
  searchStatus.hidden = message.length === 0;
}

function clearVerseSearch(): void {
  window.clearTimeout(pendingTextSearch);
  pendingTextSearch = undefined;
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

const textSearchDelay = 500;
const minTextSearchLength = 3;
let pendingTextSearch: number | undefined;

function restoreSections(): void {
  for (const group of renderedGroups) group.restore();
}

function updateVerseSearch(immediate = false): void {
  clearVerseSearch();
  const query = searchInput.value.trim();
  if (!query) {
    restoreSections();
    return;
  }
  const verses = courses[activeCourse].groups.flatMap(({ verses }) => verses);
  const matches = new Set(verses.filter((verse) => matchesVerseLabel(verse, query)).map(({ ref }) => ref));
  searchMatches = matches;

  if (isReferenceQuery(query)) {
    showSearchMatches();
    announceSearch(`${matches.size} ${matches.size === 1 ? "reference match" : "reference matches"} in this list.`);
    return;
  }
  if (query.length < minTextSearchLength) {
    showSearchMatches();
    announceSearch(`Type at least ${minTextSearchLength} characters to search verse text.`);
    return;
  }
  // Verses already in browser storage match instantly; Vedabase fills in the rest.
  for (const { ref, previewRef } of verses) {
    const preview = previewRef ? peekVersePreview(previewRef) : undefined;
    if (preview && matchesVerseText(preview, query)) matches.add(ref);
  }

  // The pending controller keeps the empty state hidden until text results arrive.
  const request = new AbortController();
  activeSearch = request;
  showSearchMatches();
  announceSearch("Searching Vedabase for verse text...");
  pendingTextSearch = window.setTimeout(() => {
    pendingTextSearch = undefined;
    void searchText(query, verses, matches, request);
  }, immediate ? 0 : textSearchDelay);
}

async function searchText(query: string, verses: readonly Verse[], matches: Set<string>, request: AbortController): Promise<void> {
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
    announceSearch("Vedabase text search failed. Showing reference and title matches only. Press Enter to try again.");
  }
}

function setVerseMemorized(ref: string, checked: boolean): void {
  if (checked) memorized.add(ref);
  else memorized.delete(ref);
  if (checked) stats.memorizedOn.set(ref, dayKey(new Date()));
  else stats.memorizedOn.delete(ref);
  persistStats();
  if (!checked) reviews.delete(ref);
  else if (!reviews.has(ref)) scheduleReview(reviews, ref, dayKey(new Date()), false);
  persistReviews();

  if (canSave) {
    try {
      saveProgress(window.localStorage, memorized);
      storageWarning.hidden = true;
    } catch {
      warnStorage(storageWarning, "Progress could not be saved to this browser. It may be lost when you reload.");
    }
  }

  updateProgress();
  updateVisibility();
}

function isGroupComplete({ rows }: RenderedGroup): boolean {
  return rows.every(({ ref }) => memorized.has(ref));
}

let toastTimer: number | undefined;
let toastUndoAction: (() => void) | undefined;
const toastDuration = 5000;

function hideToast(): void {
  window.clearTimeout(toastTimer);
  toast.classList.remove("open");
  toastUndoAction = undefined;
}

function showToast(message: string, undo?: () => void): void {
  window.clearTimeout(toastTimer);
  toastText.textContent = message;
  toastUndoAction = undo;
  toastUndo.hidden = !undo;
  toast.classList.add("open");
  toastTimer = window.setTimeout(hideToast, toastDuration);
}

function celebrate(row: HTMLElement): void {
  if (reducedMotion.matches) return;
  row.classList.remove("just-done");
  void row.offsetWidth;
  row.classList.add("just-done");
}

function toggleVerse(entry: RenderedRow): void {
  const { ref, row, checkbox, name } = entry;
  const moveFocus = document.activeElement === checkbox;
  const checked = checkbox.checked;
  const previousReview = reviews.get(ref);
  const previousDay = stats.memorizedOn.get(ref);
  const group = renderedGroups.find(({ rows }) => rows.includes(entry));
  const wasComplete = group !== undefined && isGroupComplete(group);
  setVerseMemorized(ref, checked);
  if (checked) celebrate(row);
  const completed = group !== undefined && !wasComplete && isGroupComplete(group);
  const message = checked ? `Marked ${name} memorized.` : `${name} unmarked.`;
  showToast(completed ? `${message} ${group.title} complete!` : message, () => {
    setVerseMemorized(ref, !checked);
    if (previousReview) reviews.set(ref, previousReview);
    else reviews.delete(ref);
    persistReviews();
    if (previousDay) stats.memorizedOn.set(ref, previousDay);
    else stats.memorizedOn.delete(ref);
    persistStats();
    updateVisibility();
  });

  if (moveFocus && row.hidden) focusAfterHiddenRow(entry, "checkbox", remainingOnly);
}

function toggleBookmark(entry: RenderedRow): void {
  const { ref, row, saveButton } = entry;
  const moveFocus = document.activeElement === saveButton;
  if (!savedVerses.delete(ref)) savedVerses.add(ref);

  if (canSaveBookmarks) {
    try {
      saveSavedVerses(window.localStorage, savedVerses);
      savedWarning.hidden = true;
    } catch {
      warnStorage(savedWarning, "Bookmarks could not be saved to this browser. They may be lost when you reload.");
    }
  }

  updateVisibility();
  if (moveFocus && row.hidden) focusAfterHiddenRow(entry, "saveButton", savedOnly);
}

function focusAfterHiddenRow(entry: RenderedRow, control: "checkbox" | "saveButton", fallback: HTMLElement): void {
  const rows = renderedGroups.flatMap((group) => group.rows);
  const index = rows.indexOf(entry);
  const isVisible = ({ row }: RenderedRow) => !row.closest("[hidden]");
  const next = rows.slice(index + 1).find(isVisible);
  const previous = rows.slice(0, index).reverse().find(isVisible);
  const firstVisibleGroup = renderedGroups.find(({ section }) => !section.hidden);
  (next?.[control] ?? previous?.[control] ?? firstVisibleGroup?.button ?? fallback).focus();
}

const playIcon = "M7 4v16l13-8Z";
const pauseIcon = "M7 4v16 M17 4v16";

function renderListen(): void {
  const playing = !previewAudio.paused;
  previewListen.replaceChildren(actionIcon(playing ? pauseIcon : playIcon), playing ? "Pause" : "Listen");
  previewListen.setAttribute("aria-pressed", String(playing));
}

function stopAudio(): void {
  previewAudio.pause();
  previewAudio.removeAttribute("src");
  previewAudio.load();
  previewListen.hidden = true;
  renderListen();
}

function setPreviewAudio(src: string | undefined): void {
  stopAudio();
  if (src) previewAudio.src = src;
}

function setPreviewVerse(label: string, url: string, revisedUrl?: string): void {
  previewTitle.textContent = label;
  previewEdition.textContent = revisedUrl ? "Original 1972 edition \u00b7 Vedabase.cc" : "Original edition \u00b7 Vedabase.cc";
  previewSource.href = url;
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
    previewStatus.textContent = "";
    if (isPractice) {
      practiceHint.hidden = true;
      practiceHintButton.hidden = true;
      practiceReveal.hidden = true;
      practiceMemorized.hidden = false;
      practiceRetry.hidden = false;
      previewListen.hidden = !previewAudio.getAttribute("src");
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

function showVersePreview(ref: string, label: string, url: string, revisedUrl?: string, audio?: string): void {
  practice = undefined;
  practiceStep.hidden = true;
  practiceProgress.hidden = true;
  previewDialog.classList.remove("practicing");
  practiceKeys.hidden = true;
  practiceWarning.hidden = true;
  practiceActions.hidden = true;
  previewDialog.setAttribute("aria-describedby", "preview-edition");
  setPreviewVerse(label, url, revisedUrl);
  setPreviewAudio(audio);
  previewListen.hidden = !audio;
  previewDialog.showModal();
  void revealPreview(ref);
}

function renderPracticeCard(): void {
  if (!practice) return;
  previewRequest += 1;
  stopAudio();
  const verse = practice.queue[0];
  practiceStep.textContent = verse ? `${practice.groupTitle} \u00b7 ${practice.queue.length} left` : practice.groupTitle;
  practiceProgress.max = practice.total;
  practiceProgress.value = practice.done;
  previewContent.hidden = true;
  previewEdition.hidden = true;
  previewLinks.hidden = true;
  practiceHint.hidden = true;
  practiceHint.textContent = "";
  practiceHintButton.hidden = !verse;
  practiceHintButton.disabled = false;
  practiceReveal.hidden = !verse;
  practiceReveal.disabled = false;
  practiceMemorized.hidden = true;
  practiceRetry.hidden = true;

  if (verse) {
    setPreviewVerse(verse.label, verse.url, verse.revisedUrl);
    // Recordings stay hidden until Reveal so they can't give the verse away.
    setPreviewAudio(audioUrl(verse));
    previewStatus.textContent = "Recite from memory, then reveal to check.";
    practiceReveal.focus();
  } else {
    previewTitle.textContent = practice.review ? "Review complete" : "Practice complete";
    const entries = `${practice.total} ${practice.total === 1 ? "entry" : "entries"}`;
    previewStatus.textContent = practice.review ? `Reviewed ${entries}.` : `Marked ${entries} memorized.`;
    previewClose.focus();
  }
}

function startPractice(groupTitle: string, queue: PreviewableVerse[], review = false): void {
  if (queue.length === 0) throw new Error("Cannot practice a section without previewable entries.");
  practice = { groupTitle, queue, total: queue.length, done: 0, review, lapsed: new Set() };
  practiceProgress.hidden = false;
  previewDialog.classList.add("practicing");
  practiceMemorized.textContent = review ? "Remembered" : "Mark memorized";
  practiceRetry.textContent = review ? "Forgot" : "Try again";
  const listenKey = queue.some((verse) => audioUrl(verse)) ? " \u00b7 P listen" : "";
  practiceKeys.textContent = `Keys: Space reveal \u00b7 H first line \u00b7 R ${review ? "remembered" : "memorized"} \u00b7 F ${review ? "forgot" : "try again"}${listenKey}`;
  practiceKeys.hidden = false;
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
    practice.done += 1;
    if (practice.review) {
      // A verse forgotten earlier in this session restarts at the shortest interval.
      scheduleReview(reviews, verse.ref, dayKey(new Date()), !practice.lapsed.has(verse.ref));
      persistReviews();
      updateVisibility();
    } else {
      setVerseMemorized(verse.ref, true);
      practiceWarning.textContent = storageWarning.textContent;
      practiceWarning.hidden = storageWarning.hidden;
    }
  } else {
    if (practice.review && !practice.lapsed.has(verse.ref)) {
      stats.lapses.set(verse.ref, (stats.lapses.get(verse.ref) ?? 0) + 1);
      persistStats();
      renderInsights();
    }
    practice.lapsed.add(verse.ref);
    practice.queue.push(verse);
  }
  renderPracticeCard();
}

const verseCues = new Map<Element, { ref: string; text: HTMLElement }>();
const visibleCues = new Set<Element>();
let loadingCues = 0;
let showVerseCues = true;
const cueObserver = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    if (isIntersecting && verseCues.has(target)) visibleCues.add(target);
    else visibleCues.delete(target);
  }
  loadVisibleCues();
});

function loadVisibleCues(): void {
  if (!showVerseCues) return;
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

function updateCueVisibility(checkbox: HTMLInputElement, cue: HTMLSpanElement): void {
  cue.hidden = !showVerseCues;
  if (showVerseCues) checkbox.setAttribute("aria-describedby", cue.id);
  else checkbox.removeAttribute("aria-describedby");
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
    const heading = document.createElement("h2");
    heading.className = "group-heading";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "group-toggle";
    const name = document.createElement("span");
    name.textContent = groupTitle;
    const groupProgress = document.createElement("span");
    groupProgress.className = "group-progress";
    const count = document.createElement("span");
    count.className = "group-count";
    const progress = document.createElement("progress");
    progress.max = verses.length;
    progress.setAttribute("aria-hidden", "true");
    groupProgress.append(count, progress);
    button.append(name, groupProgress);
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
      updateExpansion();
    }
    function restore(): void {
      expanded = expandedGroups.get(panel.id) ?? index === 0;
      updateExpansion();
    }
    updateExpansion();
    button.addEventListener("click", () => {
      expanded = !expanded;
      expandedGroups.set(panel.id, expanded);
      updateExpansion();
      persistView();
    });

    if (note) {
      const paragraph = document.createElement("p");
      paragraph.className = "group-note";
      paragraph.textContent = note;
      panel.append(paragraph);
    }

    const previewableVerses = verses.filter((verse): verse is PreviewableVerse => verse.previewRef !== undefined);
    const practiceButton = document.createElement("button");
    practiceButton.type = "button";
    practiceButton.className = "review-button practice-start";
    practiceButton.textContent = "Practice this section";
    practiceButton.setAttribute("aria-haspopup", "dialog");
    practiceButton.addEventListener("click", () => {
      startPractice(groupTitle, previewableVerses.filter(({ ref }) => passesReviewFilters(ref)));
    });

    const columns = document.createElement("div");
    columns.className = "verse-columns";
    columns.setAttribute("aria-hidden", "true");
    for (const title of ["Status", "Verse", "Actions"]) {
      const column = document.createElement("span");
      column.textContent = title;
      columns.append(column);
    }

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
      let cue: HTMLSpanElement | undefined;
      let dueBadge: HTMLSpanElement | undefined;
      if (previewRef) {
        cue = document.createElement("span");
        cue.className = "verse-cue";
        cue.lang = "sa-Latn";
        cue.id = `${panel.id}-cue-${ref.replaceAll("/", "-")}`;
        text.append(" ", cue);
        updateCueVisibility(checkbox, cue);
        verseCues.set(row, { ref: previewRef, text: cue });
        dueBadge = document.createElement("span");
        dueBadge.className = "due-badge";
        dueBadge.textContent = "Due";
        dueBadge.title = "Due for review";
        dueBadge.hidden = true;
        text.append(" ", dueBadge);
      }

      const actions = document.createElement("div");
      actions.className = "verse-row-actions";
      const saveButton = document.createElement("button");
      saveButton.type = "button";
      saveButton.className = "review-button icon-button verse-save";
      saveButton.setAttribute("aria-label", `Save ${verseLabel} for review`);
      saveButton.append(actionIcon("M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1Z"));
      actions.append(saveButton);
      const link = document.createElement("a");
      link.className = "review-button icon-button verse-source";
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      const linkLabel = inPurport ? "Open purport on Vedabase" : "Open on Vedabase";
      link.title = `${linkLabel} (new tab)`;
      link.setAttribute("aria-label", `${linkLabel}: ${verseLabel} (new tab)`);
      link.append(actionIcon("M13 4h7v7 M20 4l-9 9 M17 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h5"));
      if (previewRef) {
        const preview = document.createElement("button");
        preview.type = "button";
        preview.className = "review-button icon-button";
        preview.title = "Preview";
        preview.setAttribute("aria-label", `Preview ${verseLabel}`);
        preview.setAttribute("aria-haspopup", "dialog");
        preview.append(actionIcon("M2 12Q12 -2 22 12Q12 26 2 12Z M15 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0Z"));
        const audio = audioUrl({ ref, revisedUrl });
        preview.addEventListener("click", () => showVersePreview(previewRef, verseLabel, url, revisedUrl, audio));
        actions.append(preview);
      }
      actions.append(link);
      row.append(label, actions);
      list.append(row);

      const entry = { ref, name: verseLabel, row, checkbox, saveButton, cue, dueBadge };
      checkbox.addEventListener("change", () => toggleVerse(entry));
      saveButton.addEventListener("click", () => toggleBookmark(entry));
      return entry;
    });

    panel.append(practiceButton, columns, list);
    section.append(heading, panel);
    return { title: groupTitle, section, button, count, progress, rows, practiceButton, previewableVerses, open, restore };
  });

  verseGroups.replaceChildren(...renderedGroups.map(({ section }) => section));
  renderHeatmap();
  updateProgress();
  updateVisibility();
  for (const row of verseCues.keys()) cueObserver.observe(row);
}

function persistView(): void {
  try {
    saveViewState(window.localStorage, {
      course: activeCourse,
      expandedSections: Object.fromEntries(expandedGroups),
      remainingOnly: remainingOnly.checked,
      savedOnly: savedOnly.checked,
      showFirstLines: showVerseCues,
    });
  } catch {
    // View preferences are optional; the checklist works without them.
  }
}

function setVerseCuesShown(shown: boolean): void {
  showVerseCues = shown;
  toggleVerseCues.textContent = showVerseCues ? "Hide first lines" : "Show first lines";
}

for (const filter of [remainingOnly, savedOnly]) {
  filter.addEventListener("change", () => {
    updateVisibility();
    persistView();
  });
}
searchInput.addEventListener("input", () => updateVerseSearch());
clearSearch.addEventListener("click", () => {
  searchInput.value = "";
  clearVerseSearch();
  restoreSections();
  searchInput.focus();
});
searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  updateVerseSearch(true);
});
toggleVerseCues.addEventListener("click", () => {
  setVerseCuesShown(!showVerseCues);
  for (const { rows } of renderedGroups) {
    for (const { checkbox, cue } of rows) {
      if (cue) updateCueVisibility(checkbox, cue);
    }
  }
  loadVisibleCues();
  persistView();
});
previewClose.addEventListener("click", () => previewDialog.close());
previewDialog.addEventListener("close", stopAudio);
previewListen.addEventListener("click", () => {
  if (!previewAudio.paused) {
    previewAudio.pause();
    return;
  }
  previewAudio.play().catch(() => {
    if (previewDialog.open) previewStatus.textContent = "Could not play the recording.";
  });
});
for (const type of ["play", "pause", "ended"]) previewAudio.addEventListener(type, renderListen);
practiceReveal.addEventListener("click", () => {
  const verse = practice?.queue[0];
  if (verse) void revealPreview(verse.previewRef);
});
practiceHintButton.addEventListener("click", async () => {
  const verse = practice?.queue[0];
  if (!verse) return;
  const request = previewRequest;
  const isCurrent = () => previewDialog.open && request === previewRequest && practice?.queue[0] === verse;
  practiceHintButton.disabled = true;
  try {
    const line = firstVerseLine((await loadVersePreview(verse.previewRef)).transliteration);
    if (!isCurrent()) return;
    // SECURITY_NOTE: Render external text as text, never as HTML.
    practiceHint.textContent = line;
    practiceHint.hidden = false;
    practiceHintButton.hidden = true;
    practiceReveal.focus();
  } catch {
    if (!isCurrent()) return;
    previewStatus.textContent = "Could not load the first line. Try again or select Reveal.";
    practiceHintButton.disabled = false;
  }
});
practiceMemorized.addEventListener("click", () => advancePractice(true));
practiceRetry.addEventListener("click", () => advancePractice(false));
const practiceShortcuts: Record<string, HTMLButtonElement> = {
  " ": practiceReveal,
  h: practiceHintButton,
  r: practiceMemorized,
  f: practiceRetry,
  p: previewListen,
};
previewDialog.addEventListener("keydown", (event) => {
  if (!practice || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
  const target = practiceShortcuts[event.key.toLowerCase()];
  // Space on any other focused button keeps its native click.
  if (!target || (event.key === " " && event.target instanceof HTMLButtonElement && event.target !== practiceReveal)) return;
  event.preventDefault();
  if (!target.hidden && !target.disabled) target.click();
});
reviewDueButton.addEventListener("click", () => {
  const queue = dueVerses();
  if (queue.length > 0) startPractice("Review due", queue, true);
});
for (const id of courseIds) {
  courseButtons[id].addEventListener("click", () => {
    if (id === activeCourse) return;
    searchInput.value = "";
    clearVerseSearch();
    hideToast();
    activeCourse = id;
    renderChecklist();
    persistView();
    scrollActiveCourseIntoView();
  });
}

function scrollActiveCourseIntoView(): void {
  const button = courseButtons[activeCourse];
  if (coursePicker.scrollWidth <= coursePicker.clientWidth) return;
  const left = button.offsetLeft - (coursePicker.clientWidth - button.offsetWidth) / 2;
  coursePicker.scrollTo({ left, behavior: reducedMotion.matches ? "auto" : "smooth" });
}

heatmap.addEventListener("click", (event) => {
  const ref = event.target instanceof HTMLElement ? event.target.dataset.ref : undefined;
  if (!ref) return;
  const group = renderedGroups.find(({ rows }) => rows.some((entry) => entry.ref === ref));
  const entry = group?.rows.find((candidate) => candidate.ref === ref);
  if (!group || !entry) return;
  group.open();
  if (entry.row.closest("[hidden]")) {
    showToast(`${entry.name} is hidden by the current filters.`);
    return;
  }
  entry.row.scrollIntoView({ block: "center", behavior: reducedMotion.matches ? "auto" : "smooth" });
  entry.checkbox.focus({ preventScroll: true });
});

let prefetching = false;
function prefetchAllVerses(): void {
  if (prefetching) return;
  prefetching = true;
  const ordered = [activeCourse, ...courseIds.filter((id) => id !== activeCourse)];
  const refs = ordered.flatMap((id) => courses[id].groups.flatMap(({ verses }) => verses.flatMap(({ previewRef }) => previewRef ?? [])));
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  void prefetchVerses(refs, {
    isCached: isVerseStored,
    load: async (ref) => {
      await loadVersePreview(ref);
      // A full or blocked store would refetch every visit, so treat it as a failure and stop early.
      if (!isVerseStored(ref)) throw new Error("Verse could not be stored.");
    },
    canFetch: () => navigator.onLine && connection?.saveData !== true,
    wait: (ms) => new Promise((resolve) => window.setTimeout(resolve, ms)),
  }).finally(() => {
    prefetching = false;
  });
}
window.addEventListener("online", prefetchAllVerses);

toastUndo.addEventListener("click", () => {
  const undo = toastUndoAction;
  hideToast();
  undo?.();
});

try {
  const view = loadViewState(window.localStorage);
  activeCourse = view.course;
  for (const [id, expanded] of Object.entries(view.expandedSections)) expandedGroups.set(id, expanded);
  remainingOnly.checked = view.remainingOnly;
  savedOnly.checked = view.savedOnly;
  setVerseCuesShown(view.showFirstLines);
} catch {
  // Storage is blocked; start with the default view.
}

renderChecklist();
coursePicker.hidden = false;
insights.hidden = false;
scrollActiveCourseIntoView();
toggleVerseCues.hidden = false;
// Safari lacks requestIdleCallback.
if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(prefetchAllVerses, { timeout: 5_000 });
else setTimeout(prefetchAllVerses, 3_000);
