# GeetCode MVP plan

## Learner flow

1. Start on **Bhakti Sastri** or switch to **Bhakti Vaibhav**, **Bhakti Vedanta**, or a **Bhagavad-gita Sloka Ratnavali** level.
2. Browse verse references in collapsible units, cantos, or chapters. Each section shows memorization progress above its checklist rows.
3. Use the eye icon for an inline preview or the external-link icon to open Vedabase in a new tab without losing the checklist.
4. Return and toggle **Memorized**. A learner should check it only when ready to recite both the Sanskrit and English translation.
5. See `X of Y memorized` for the selected course. Use **Show remaining** to hide memorized entries.
6. Bookmark tricky verses without changing memorization progress. Use **Saved only** to review them in the checklist or Practice mode.
7. Review memorized verses when due: 1, 3, 7, then every 30 days. A lapse restarts at one day.
8. Open Stats in the header to view the course heat map and memorization/review summaries on a separate page.

Store completion and bookmarks separately by stable verse ID. Review schedules live under `geetcode:review:v1` as `{ ref: { step, due } }`, with `due` as a local `YYYY-MM-DD` date. All three stay in the current browser; they do not sync across devices and can be lost when browser data is cleared. GeetCode tracks self-reported memorization; it does not grade recitation or certify exam readiness.

Verse text comes from the Vedabase.cc API, which asks clients to store what they download. Save each validated verse in the learner's browser under `geetcode:verse:v1:<ref>` and reuse it on later visits. Do not bundle verse text or translations in the repository.

## Bhakti Sastri

Source: the five-unit syllabus image supplied in chat. The provider and version are not shown.

| Unit | References in source order | New entries |
| --- | --- | ---: |
| 1 | Gita: 2.7, 2.44, 2.13, 2.20, 3.27, 4.2, 4.8, 4.9, 4.34, 5.22, 5.29, 6.47 | 12 |
| 2 | Gita: 7.5, 7.14, 7.19, 8.5, 8.16, 9.2, 9.4, 9.14, 9.25, 9.26, 9.27, 9.29, 10.8, 10.10 | 14 |
| 3 | Gita: 13.22, 13.23, 14.26, 15.15, 15.7, 18.54, 18.55, 18.65, 18.66 | 9 |
| 4 | Nectar of Devotion: 1.1.11, 1.1.12, 1.2.234, 1.2.255 | 4 |
| 5 | Sri Isopanisad Invocation and Mantra 1; Nectar of Instruction Texts 1-4 | 6 |
| **Total** | | **45** |

Display Unit 1 in verse-number order, placing 2.44 after 2.20 rather than in source order.

Keep all existing verse IDs so progress carries over. Preview verse text through the Vedabase.cc API.

Unit 4 links match the numbered stanzas in the [GRETIL Sanskrit edition of Bhakti-rasamrita-sindhu](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_rUpagosvAmin-haribhaktirasAmRtasindhu.xml) to Caitanya-caritamrita:

| Nectar of Devotion | Caitanya-caritamrita |
| --- | --- |
| 1.1.11 | [Madhya 19.167](https://vedabase.cc/cc/madhya/19/167/) |
| 1.1.12 | [Madhya 19.170](https://vedabase.cc/cc/madhya/19/170/) |
| 1.2.234 | [Madhya 17.136](https://vedabase.cc/cc/madhya/17/136/) |
| 1.2.255 | [Adi 7.92, purport](https://vedabase.cc/cc/adi/7/92/) |

Only preview the first three. For 1.2.255, the API would preview the main verse of Adi 7.92, not the quotation in its purport.

## Bhakti Vaibhav

Source: [*Bhagavata Ratnamala: A Necklace of Nectar Verses*](./references/bhakti-vaibhav-shlokas.pdf), Cantos 1-6, condensed for the Bhakti Vaibhava course and compiled by Gauranga Darshan Das. Keep references in booklet order, with these checklist totals:

| Canto | Entries |
| --- | ---: |
| 1 | 16 |
| 2 | 7 |
| 3 | 17 |
| 4 | 11 |
| 5 | 11 |
| 6 | 13 |
| **Total** | **75** |

Keep SB 3.29.11-12 as one entry, as in the booklet. Link to the corresponding Vedabase.cc verses. The PDF is a repository reference, not part of the site build.

## Bhakti Vedanta

Source: eight syllabus photos supplied in chat, numbered 1-77. Keep the reference order within each Srimad Bhagavatam canto:

| Canto | Entries |
| --- | ---: |
| 7 | 9 |
| 8 | 6 |
| 9 | 4 |
| 10 | 40 |
| 11 | 15 |
| 12 | 3 |
| **Total** | **77** |

Keep SB 10.6.37-38 as one entry. SB 8.3.20 and 9.4.18 link to the combined Vedabase.cc pages for 8.3.20-21 and 9.4.18-20, respectively. Their checkboxes cover only the numbered syllabus verse, so do not preview the longer passage.

Use Vedabase.cc through Canto 10, Chapter 13. The remaining chapters of Canto 10 and Cantos 11-12 link to Vedabase.io and are link-only. References were checked against the respective Vedabase indexes.

## Bhagavad-gita Sloka Ratnavali

- [VS Nectar Level 1](https://vsnectar.web.app/sb/13_3): 100 verses in 97 entries. BG 10.12-13, 12.6-7, and 12.13-14 each count as one entry.
- [VS Nectar Level 2](https://vsnectar.web.app/sb/13_5): 100 verses in 98 entries. BG 2.42-43 and 12.18-19 each count as one entry.

Keep the source order within 18 chapters for each level. Use the existing Gita verse IDs so shared verses carry progress between lists.

## Stack and hosting

- **Frontend:** Vite, vanilla TypeScript, plain CSS, and typed verse data.
- **Storage:** Browser `localStorage`. No backend, database, or accounts for v1.
- **Hosting:** GitHub Pages on GitHub Free, from a public `geetcode` repository under the user's personal GitHub account. Target URL: `https://<username>.github.io/geetcode/`.
- **Deployment:** Set Vite's `base` to `/geetcode/`. Set the Pages source to GitHub Actions and use a workflow that builds with `npm run build` and publishes `dist` on pushes to `main`.

## Build and verification

1. Record syllabus provider/version if available. All 35 Vedabase links were verified against their page titles during implementation.
2. Build the static checklist and browser-local progress.
3. Verify that opening Vedabase leaves the checklist available; marking and unmarking update progress for the selected list and survive reload; switching lists preserves progress; and **Show remaining** hides completed entries. Check keyboard navigation and mobile layout.
4. After deployment, smoke-test the live `/geetcode/` URL. Confirm that styles and scripts load from the project subpath and progress survives a reload there.
