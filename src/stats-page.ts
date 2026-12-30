import { courseIds, courses, type CourseId } from "./catalog.ts";
import { loadProgress, loadSavedVerses } from "./progress.ts";
import { dayKey, isReviewDue, loadReviews } from "./review.ts";
import { dueSummary, loadStats, mostForgotten, weeklyMemorized } from "./stats.ts";
import { defaultViewState, loadViewState, saveViewState } from "./view-state.ts";

function requireElement<T extends HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing stats page element: ${selector}`);
  return element;
}

const coursePicker = requireElement<HTMLElement>(".course-picker");
const courseDescription = requireElement<HTMLElement>("#stats-course-description");
const heatmap = requireElement<HTMLElement>("#heatmap");
const statsWeek = requireElement<HTMLElement>("#stats-week");
const statsDue = requireElement<HTMLElement>("#stats-due");
const statsUpcoming = requireElement<HTMLElement>("#stats-upcoming");
const statsWeeks = requireElement<HTMLOListElement>("#stats-weeks");
const statsForgotten = requireElement<HTMLOListElement>("#stats-forgotten");
const statsForgottenEmpty = requireElement<HTMLElement>("#stats-forgotten-empty");
const themeToggle = requireElement<HTMLButtonElement>("#theme-toggle");

const courseButtons: Record<CourseId, HTMLButtonElement> = {
  sastri: document.querySelector<HTMLButtonElement>("#stats-course-sastri")!,
  vaibhav: document.querySelector<HTMLButtonElement>("#stats-course-vaibhav")!,
  vedanta: document.querySelector<HTMLButtonElement>("#stats-course-vedanta")!,
  ratnavali: document.querySelector<HTMLButtonElement>("#stats-course-ratnavali")!,
  ratnavali2: document.querySelector<HTMLButtonElement>("#stats-course-ratnavali-2")!,
};

let activeCourse: CourseId = "sastri";
let viewState = defaultViewState();
try {
  viewState = loadViewState(window.localStorage);
  activeCourse = viewState.course;
} catch {
  // Storage is blocked; use the default course.
}

function setTheme(theme: "light" | "dark"): void {
  document.documentElement.dataset.theme = theme;
  themeToggle.hidden = false;
  const label = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
  themeToggle.setAttribute("aria-label", label);
  themeToggle.title = label;
  themeToggle.textContent = theme === "dark" ? "\u2600" : "\u263D";
}

const themeKey = "geetcode:theme";
let theme: "light" | "dark" = "dark";
try {
  const saved = window.localStorage.getItem(themeKey);
  if (saved === "light" || saved === "dark") theme = saved;
} catch {
  // Storage is blocked; use the dark theme.
}
setTheme(theme);
themeToggle.addEventListener("click", () => {
  theme = theme === "dark" ? "light" : "dark";
  setTheme(theme);
  try {
    window.localStorage.setItem(themeKey, theme);
  } catch {
    // Theme still applies for this visit.
  }
});

function render(): void {
  const course = courses[activeCourse];
  courseDescription.textContent = course.description;
  for (const id of courseIds) {
    courseButtons[id].setAttribute("aria-pressed", String(id === activeCourse));
  }

  let memorized = new Set<string>();
  let savedVerses = new Set<string>();
  let reviews = new Map();
  let stats = loadStats(window.localStorage);
  try {
    memorized = loadProgress(window.localStorage);
    savedVerses = loadSavedVerses(window.localStorage);
    reviews = loadReviews(window.localStorage);
  } catch {
    memorized = new Set();
  }

  const verses = course.groups.flatMap(({ verses: entries }) => entries);
  const refs = verses.map(({ ref }) => ref);
  const done = refs.filter((ref) => memorized.has(ref));
  const today = dayKey(new Date());
  let due = 0;

  heatmap.replaceChildren(...course.groups.map(({ verses: entries }) => {
    const group = document.createElement("span");
    group.className = "heat-group";
    for (const { ref, label } of entries) {
      const isDone = memorized.has(ref);
      const isDue = isDone && isReviewDue(reviews, ref, today);
      if (isDue) due += 1;
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = `heat-cell${isDone ? " done" : ""}${isDue ? " due" : ""}${savedVerses.has(ref) ? " saved" : ""}`;
      cell.dataset.ref = ref;
      cell.setAttribute("aria-label", `${label}: ${isDue ? "due for review" : isDone ? "memorized" : "not memorized"}`);
      cell.title = `${label}: ${isDue ? "due for review" : isDone ? "memorized" : "not memorized"}`;
      group.append(cell);
    }
    return group;
  }));
  heatmap.setAttribute("role", "group");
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

for (const id of courseIds) {
  courseButtons[id].addEventListener("click", () => {
    if (id === activeCourse) return;
    activeCourse = id;
    viewState.course = id;
    try {
      saveViewState(window.localStorage, viewState);
    } catch {
      // The selected course still applies for this visit.
    }
    render();
  });
}

heatmap.addEventListener("click", (event) => {
  const ref = event.target instanceof HTMLElement ? event.target.dataset.ref : undefined;
  if (!ref) return;
  window.location.href = `./#course=${activeCourse}&verse=${encodeURIComponent(ref)}`;
});

render();
coursePicker.hidden = false;
