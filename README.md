# GeetCode

A memorization tracker with four study lists:

- **Bhakti Sastri:** 45 entries in five units.
- **Bhakti Vaibhav:** 75 entries from *Bhagavata Ratnamala*, grouped by Srimad Bhagavatam Cantos 1-6.
- **Bhagavad-gita Sloka Ratnavali - Level 1:** 100 verses in 97 entries from the [VS Nectar list](https://vsnectar.web.app/sb/13_3), grouped by chapter.
- **Bhagavad-gita Sloka Ratnavali - Level 2:** 100 verses in 98 entries from the [VS Nectar list](https://vsnectar.web.app/sb/13_5), grouped by chapter.

Open a verse on Vedabase and mark it memorized when ready. A Gita verse shared across study lists is marked in each list. Progress stays in this browser without an account; clearing site data removes it.

Select a unit, canto, or chapter header to expand or collapse its verses. The first section opens by default, and each header shows progress even when closed.

Checklist rows show the first transliterated line beside the verse number as they come into view. Speaker headings are skipped, and link-only entries keep their reference alone.

**Search verses** looks in the current list by reference or by words in the transliteration and English translation. Text searches use Vedabase.cc and may be partial for broad queries; link-only entries are searchable by label. **Random shloka** jumps to a verse matching the current search and **Show remaining** filters.

Choose **Practice this section** to recite one verse at a time with the text hidden. **Reveal** shows the verse, **Mark memorized** saves it to the checklist, and **Try again** moves it to the end of the session. Practice respects **Show remaining** and skips link-only entries.

Use the header button to switch between light and dark mode. The choice is saved in this browser.

[Open GeetCode](https://ysshuklashreyank.github.io/geetcode/)

Previews fetch Sanskrit, transliteration, and English translation from the [Vedabase.cc API](https://vedabase.cc/en/api/) on demand. They label the original edition; Gita previews also link to the revised edition on Vedabase.io. No key or backend required. The four Nectar of Devotion entries link to matching Caitanya-caritamrita passages. Three have previews; 1.2.255 is a quotation in the purport to Adi 7.92 and is link-only.

Expand **Word meanings** below the English translation when Vedabase provides a word-by-word gloss. In Practice mode, it becomes available only after **Reveal**.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open the Vite URL at `/geetcode/`. Run `npm test` for the progress and catalog tests and `npm run build` for type-checking and the production build. Use `npm run preview` to serve the build locally.

## Publish on GitHub Pages

1. Push to a public personal GitHub repository named `geetcode`.
2. Under **Settings > Pages > Build and deployment**, set **Source** to **GitHub Actions**.
3. Run **Deploy to GitHub Pages** from **Actions**, or push to `main`. The workflow tests and builds the app, then publishes `dist`.
4. Open `https://<username>.github.io/geetcode/`.

The site base is `/geetcode/`. Update it in [vite.config.ts](./vite.config.ts) if the repository name or hosting path changes.
