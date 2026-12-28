# GeetCode

A Bhagavad-gita memorization checklist. Pick a set, open a verse on Vedabase, and mark it memorized when ready. Progress is saved in this browser without an account. Clearing site data removes it.

Select a unit or chapter header to expand or collapse its verses. The first section opens by default, and each header shows progress even when closed. Open sections are remembered while switching sets on the same page.

[Open GeetCode](https://ysshuklashreyank.github.io/geetcode/)

- **Bhakti Sastri - Bhagavad-gita:** 35 verses from the Gita portion of the supplied syllabus. Not the full exam list.
- **Full Bhakti Sastri:** 45 entries grouped into five units, with cumulative Unit 5 review.
- **Starter Set:** Five shared verses for a short practice round.

Previews fetch Sanskrit, transliteration, and English translation from the [Vedabase.cc API](https://vedabase.cc/en/api/) on demand. They label the original edition; Gita previews also link to the revised edition on Vedabase.io. No key or backend required. The four Nectar of Devotion references remain checkable, but link to the book rather than offering an unverified verse preview.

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
