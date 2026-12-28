# GeetCode MVP plan

## Learner flow

1. Start on **Bhakti Sastri - Bhagavad-gita** or switch to **Starter Set**. Label the Starter Set as a short practice list, not the full exam syllabus.
2. Browse verse references. Group Bhakti Sastri by syllabus unit; group the Starter Set by chapter.
3. Use **Open on Vedabase** to open the verse in a new tab without losing the checklist.
4. Return and toggle **Memorized**. For the Bhakti Sastri set, a learner should check it only when ready to recite both the Sanskrit and English translation.
5. See `X of Y memorized` for the selected set. Use **Show remaining** to hide memorized verses.

Use one verse catalog with a stable chapter-and-verse ID and a verified Vedabase URL for each entry. Sets reference catalog IDs in display order. Store completion by verse ID, not by set, so progress stays consistent between sets. Save progress in the current browser; it does not sync across devices and can be lost when browser data is cleared.

## Bhakti Sastri - Bhagavad-gita

Source: the syllabus image supplied in the planning chat, headed **Bhakti - sastri Verses for Memorization**. It does not show a provider or version. This is the Gita subset from that image, not a claim about a universal syllabus. Preserve the reference order shown in the source.

| Unit | Bhagavad-gita references | New verses |
| --- | --- | ---: |
| 1 | 2.7, 2.44, 4.8, 4.9 | 4 |
| 2 | 2.13, 2.20, 3.27, 5.22, 5.29, 6.47 | 6 |
| 4 | 7.5, 7.14, 7.19, 8.5, 8.16, 9.2, 9.4, 9.14, 9.25, 9.26, 9.27, 9.29, 10.8, 10.10 | 14 |
| 6 | 13.22, 13.23, 14.26, 15.15, 15.7 | 5 |
| 7 | 4.2, 4.34, 18.54, 18.55, 18.65, 18.66 | 6 |
| **Total** | | **35** |

- **Unit 7 is cumulative.** Let learners review all 35 in-scope verses, including the six new ones. Earlier verses retain their existing progress and do not increase the set total.
- **Full syllabus: 45 verses.** Unit 3 has eight references from *Nectar of Devotion* and *Nectar of Instruction*. Unit 5 has two from *Sri Isopanisad*. These ten are outside v1. Make this limitation visible on the set.
- The source calls for oral assessment at the end of each module. GeetCode tracks self-reported memorization; it does not grade recitation or certify exam readiness.

## Starter Set

References in order: **2.13, 2.20, 6.47, 9.26, 18.66**. All five are also in the Bhakti Sastri set, so progress carries over.

## Stack and hosting

- **Frontend:** Vite, vanilla TypeScript, plain CSS, and typed verse and set data files.
- **Storage:** Browser `localStorage`. No backend, database, or accounts for v1.
- **Hosting:** GitHub Pages on GitHub Free, from a public `geetcode` repository under the user's personal GitHub account. Target URL: `https://<username>.github.io/geetcode/`.
- **Deployment:** Set Vite's `base` to `/geetcode/`. Set the Pages source to GitHub Actions and use a workflow that builds with `npm run build` and publishes `dist` on pushes to `main`.

## Build and verification

1. Record syllabus provider/version if available. All 35 Vedabase links were verified against their page titles during implementation.
2. Build the static checklist and browser-local progress.
3. Verify that opening Vedabase leaves the checklist available; marking and unmarking update progress immediately and survive reload; shared verses stay in sync; **Show remaining** hides completed entries; and cumulative review does not double-count. Check keyboard navigation and mobile layout.
4. After deployment, smoke-test the live `/geetcode/` URL. Confirm that styles and scripts load from the project subpath and progress survives a reload there.
