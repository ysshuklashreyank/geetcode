import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const versePrefix = "https://vedabase.cc/api/v1/verse/";

test.beforeEach(async ({ page }) => {
  // SECURITY_NOTE: Tests never reach the real Vedabase; every request is answered or blocked locally.
  await page.route("https://vedabase.cc/**", async (route) => {
    const url = route.request().url();
    if (!url.startsWith(versePrefix)) return route.abort();
    const ref = decodeURIComponent(new URL(url).pathname.slice(new URL(versePrefix).pathname.length));
    await route.fulfill({
      json: {
        ref,
        lang: "en",
        format: "markdown",
        devanagari: `> देवनागरी ${ref}`,
        verse_text: `> first line of ${ref}\n> second line of ${ref}`,
        translation: `**Translation of ${ref}.**`,
        synonyms: "*word* — meaning",
      },
    });
  });
});

/** Seeds localStorage once per test so reloads keep what the app saved. */
async function seed(page: Page, items: Record<string, unknown>): Promise<void> {
  await page.addInitScript((entries) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
  }, items);
}

test("marking a verse updates progress, and undo restores it", async ({ page }) => {
  await page.goto("./");
  const checkbox = page.getByRole("checkbox", { name: "Verse 2.7 memorized" });
  await checkbox.check();
  await expect(page.locator("#progress-count")).toHaveText("1 of 45 memorized");
  await expect(page.locator("#toast")).toContainText("Marked BG 2.7 memorized.");

  await page.getByRole("button", { name: "Undo" }).click();
  await expect(checkbox).not.toBeChecked();
  await expect(page.locator("#progress-count")).toHaveText("0 of 45 memorized");
});

test("practice session marks verses memorized and counts this week", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Practice this section" }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator("#practice-step")).toContainText("12 left");
  await dialog.getByRole("button", { name: "Reveal" }).click();
  await expect(dialog.locator("#preview-translation")).toHaveText("Translation of bg/2/7.");
  await dialog.getByRole("button", { name: "Mark memorized" }).click();
  await expect(dialog.locator("#practice-step")).toContainText("11 left");
  await dialog.getByRole("button", { name: "Close" }).click();

  await expect(page.locator("#progress-count")).toHaveText("1 of 45 memorized");
  await page.getByRole("link", { name: "Stats", exact: true }).click();
  await expect(page.locator("#stats-week")).toHaveText("1");
});

test("forgetting in review records a lapse in stats", async ({ page }) => {
  await seed(page, {
    "geetcode:memorized:v1": ["2.7", "2.13"],
    "geetcode:review:v1": { "2.7": { step: 1, due: "2000-01-01" }, "2.13": { step: 3, due: "2999-01-01" } },
  });
  await page.goto("./");
  await page.getByRole("button", { name: "Review 1 due" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Reveal" }).click();
  await dialog.getByRole("button", { name: "Forgot" }).click();
  await dialog.getByRole("button", { name: "Reveal" }).click();
  await dialog.getByRole("button", { name: "Remembered" }).click();
  await expect(page.locator("#preview-title")).toHaveText("Review complete");
  await dialog.getByRole("button", { name: "Close" }).click();

  await page.getByRole("link", { name: "Stats", exact: true }).click();
  await expect(page.locator("#stats-forgotten")).toHaveText("BG 2.7 \u2014 1\u00d7");
  await expect(page.locator("#stats-due")).toHaveText("0");
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("geetcode:stats:v1") ?? "{}"));
  expect(stored.lapses).toEqual({ "2.7": 1 });
});

test("heat map click opens the section and focuses the verse", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("link", { name: "Stats", exact: true }).click();
  await page.locator('.heat-cell[data-ref="7.5"]').click();
  await expect(page).toHaveURL(/#course=sastri&verse=7\.5/);
  await expect(page.getByRole("checkbox", { name: "Verse 7.5 memorized" })).toBeFocused();
});

test("recordings play in previews and stay hidden in practice until Reveal", async ({ page, request }) => {
  await page.goto("./");
  const dialog = page.getByRole("dialog");
  await page.getByRole("button", { name: "Preview BG 2.13" }).click();
  const listen = dialog.getByRole("button", { name: "Listen" });
  await expect(listen).toBeVisible();
  const src = await page.locator("#preview-audio").getAttribute("src");
  expect(src).toBe("audio/ratnavali/2.13.mp3");
  const audio = await request.get(src ?? "");
  expect(audio.ok()).toBe(true);
  expect((await audio.body()).length).toBeGreaterThan(10_000);
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(page.locator("#preview-audio")).not.toHaveAttribute("src");

  await page.getByRole("button", { name: "Practice this section" }).first().click();
  await expect(listen).toBeHidden();
  await dialog.getByRole("button", { name: "Reveal" }).click();
  await expect(listen).toBeVisible();
  await expect(page.locator("#practice-keys")).toContainText("P listen");
});

test("verses download silently in the background", async ({ page }) => {
  await page.goto("./");
  await expect.poll(() => page.evaluate(() =>
    Object.keys(localStorage).filter((key) => key.startsWith("geetcode:verse:v1:")).length), { timeout: 15_000 })
    .toBeGreaterThanOrEqual(3);
  await expect(page.locator(".warning:visible")).toHaveCount(0);
});

for (const theme of ["dark", "light"] as const) {
  test(`has no detectable accessibility violations in ${theme} mode`, async ({ page }) => {
    test.setTimeout(60_000);
    await seed(page, { "geetcode:memorized:v1": ["2.7"], "geetcode:theme": theme });
    await page.goto("./");
    await expect(page.locator(".verse-cue").first()).toContainText("first line");
    const pageResults = await new AxeBuilder({ page }).analyze();
    expect(pageResults.violations).toEqual([]);

    await page.getByRole("link", { name: "Stats", exact: true }).click();
    const statsResults = await new AxeBuilder({ page }).analyze();
    expect(statsResults.violations).toEqual([]);

    await page.getByRole("link", { name: "Checklist", exact: true }).click();
    await page.getByRole("button", { name: "Practice this section" }).first().click();
    await page.getByRole("dialog").getByRole("button", { name: "Reveal" }).click();
    await expect(page.locator("#preview-translation")).toBeVisible();
    const dialogResults = await new AxeBuilder({ page }).include("#verse-preview").analyze();
    expect(dialogResults.violations).toEqual([]);
  });
}
