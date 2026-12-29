# GeetCode

A memorization tracker with five study lists:

- **Bhakti Sastri:** 45 entries in five units.
- **Bhakti Vaibhav:** 75 entries from *Bhagavata Ratnamala*, grouped by Srimad Bhagavatam Cantos 1-6.
- **Bhakti Vedanta:** 77 entries from the supplied syllabus photos, grouped by Srimad Bhagavatam Cantos 7-12.
- **Bhagavad-gita Sloka Ratnavali - Level 1:** 100 verses in 97 entries from the [VS Nectar list](https://vsnectar.web.app/sb/13_3), grouped by chapter.
- **Bhagavad-gita Sloka Ratnavali - Level 2:** 100 verses in 98 entries from the [VS Nectar list](https://vsnectar.web.app/sb/13_5), grouped by chapter.

Use the eye icon to preview a verse or the external-link icon to open Vedabase in a new tab. Mark the verse memorized when ready; a short notice lets you **Undo** a mistaken tick, and a section gets a check mark once every verse in it is memorized. A Gita verse shared across study lists is marked in each list. Progress stays in this browser without an account; clearing site data removes it.

See overall progress beside the course title on desktop and below it on mobile. Select a unit, canto, or chapter header to expand or collapse its verses. The first section opens by default, and each header shows its own progress bar even when closed.

Checklist rows show the first transliterated line beside the verse number as they come into view. Speaker headings are skipped, and link-only entries keep their reference alone. Use **Hide first lines** to quiz yourself by reference, then **Show first lines** to bring the hints back. This setting applies across study lists and does not change verse previews or search.

GeetCode reopens where you left off: the last study list, open sections, **Show remaining**, **Saved only**, and first-line visibility are remembered in this browser. Search text is not. Clearing a search closes sections it opened.

Use the bookmark icon to save a verse for review without changing whether it is memorized. Bookmarks stay in this browser and carry across lists that share the same verse. Turn on **Saved only** to show your bookmarks for the current course.

Type in the search box to filter the current list as you go, by reference or by words in the transliteration and English translation. Reference and title matches appear instantly, as do text matches for verses already saved in this browser. Matching ignores diacritics and spacing and accepts common spellings, so `krishna`, `krsna`, and `kṛṣṇa` match, as do `dehinosmin` and `dehino 'smin`. Text search on Vedabase.cc starts at three characters, after a short pause in typing or when you press Enter, and retries with transliteration spelling when the first query finds nothing. It may be partial for broad queries; link-only entries are searchable by label.

Choose **Practice this section** to recite one verse at a time with the text hidden. **Show first line** gives the opening line as a hint, **Reveal** shows the verse, **Mark memorized** updates your progress without removing its bookmark, and **Try again** moves it to the end of the session. On a keyboard, press Space to reveal, H for the first line, R for Mark memorized or Remembered, and F for Try again or Forgot. Practice respects **Show remaining** and **Saved only** and skips link-only entries.

Memorized verses come back for review after 1, 3, 7, and then every 30 days. Due verses show a **Due** tag, and **Review N due** under your progress starts a session for the current course. **Remembered** moves the verse to the next interval; **Forgot** sends it to the end of the session and restarts it at one day. Verses memorized before reviews existed start out due. Review dates stay in this browser.

Below the course picker, a heat map shows one square per entry: grey for not yet memorized, green for memorized, and amber for due for review. An outline marks a bookmark. Click a square to jump to its verse. Open **Stats** for the current course: verses memorized this week and in each of the last four weeks, reviews due today and in the next seven days, and the verses most often forgotten in review. Weekly counts start from the day you mark a verse; verses marked before stats existed are not counted. Stats stay in this browser.

Use the sun or moon icon in the header to switch between light and dark mode. The choice is saved in this browser.

[Open GeetCode](https://ysshuklashreyank.github.io/geetcode/)

Previews fetch Sanskrit, transliteration, and English translation from the [Vedabase.cc API](https://vedabase.cc/en/api/) on demand. They label the original edition and link only to Vedabase.cc. No key or backend required. Each verse is saved in this browser after its first download, so later visits reuse it without calling Vedabase.cc. After the page loads, GeetCode quietly downloads every previewable verse from all study lists, current list first, about one per second. It pauses when offline or when the browser asks to save data, and stops after repeated errors. Downloaded verses make previews, practice, and text search instant and available offline. Clearing site data removes saved verses along with progress. The four Nectar of Devotion entries link to matching Caitanya-caritamrita passages. Three have previews; 1.2.255 is a quotation in the purport to Adi 7.92 and is link-only.

In Bhakti Vedanta, Canto 10 from Chapter 14 onward and Cantos 11-12 open on Vedabase.io without an inline preview. SB 8.3.20 and 9.4.18 are also link-only because Vedabase combines them with later verses; only the named verse counts toward progress.

Expand **Word meanings** below the English translation when Vedabase provides a word-by-word gloss. In Practice mode, it becomes available only after **Reveal**.

All 97 Sloka Ratnavali Level 1 verses have a recitation recorded for GeetCode. Choose **Listen** in the preview; in Practice mode it appears after **Reveal**, and P plays or pauses it. The same recording plays wherever that Gita verse appears in another list. Files are in `public/audio/ratnavali/<ref>.mp3` (for example `10.12-13.mp3`), so a re-recording replaces a file of the same name. They were cleaned with ffmpeg (high-pass at 70 Hz, light denoise, short fade-in and fade-out, peak limit) and saved as 48 kbps mono MP3, which plays in every major browser.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open the Vite URL at `/geetcode/`. Run `npm test` for the unit tests and `npm run build` for type-checking and the production build. Use `npm run preview` to serve the build locally.

Run `npx playwright install chromium` once, then `npm run e2e` for browser tests in Chromium. They build the app, serve it on port 4318, answer Vedabase requests with local fixtures, and run an [axe](https://github.com/dequelabs/axe-core) accessibility scan in light and dark mode.

## Publish on GitHub Pages

1. Push to a public personal GitHub repository named `geetcode`.
2. Under **Settings > Pages > Build and deployment**, set **Source** to **GitHub Actions**.
3. Run **Deploy to GitHub Pages** from **Actions**, or push to `main`. The workflow runs unit and browser tests, builds the app, then publishes `dist`.
4. Open `https://<username>.github.io/geetcode/`.

The site base is `/geetcode/`. Update it in [vite.config.ts](./vite.config.ts) if the repository name or hosting path changes.
