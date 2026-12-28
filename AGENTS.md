# GeetCode project context

GeetCode is a shloka memorization tracker inspired by the [NeetCode practice list](https://neetcode.io/practice/practice/neetcode150). Learners choose a course, open a verse on Vedabase, practice, then return to mark it memorized.

Read [PLAN.md](./PLAN.md) before changing the product. It records list sources and verification steps.

## Current decisions

- Start with a simple, mobile-friendly checklist, not a roadmap graph.
- Default to **Bhakti Sastri** (45 entries in five units). Offer **Bhakti Vaibhav** (75 entries in Cantos 1-6), **Bhakti Vedanta** (77 entries in Cantos 7-12), and **Bhagavad-gita Sloka Ratnavali** Levels 1 and 2 (97 and 98 entries by chapter) as separate checklists.
- Link to Vedabase.cc and preview its attributed original editions on demand. Unit 4 uses matching Caitanya-caritamrita passages; 1.2.255 links to a purport and has no preview. Gita previews also link to the revised Vedabase.io edition. Bhakti Vedanta uses link-only entries when Vedabase.cc lacks the exact passage; later cantos use Vedabase.io.
- Use Vite, vanilla TypeScript, and plain CSS. Deploy the static build to GitHub Pages from a public `geetcode` repository under the user's personal GitHub account.
- Store progress by verse ID in browser `localStorage`, with no account or cross-device sync. Keep existing IDs so saved progress survives checklist updates.

**Status:** MVP deployed at [GeetCode](https://ysshuklashreyank.github.io/geetcode/). All 35 Vedabase links were checked against their verse page titles. Syllabus provider/version is still unverified.

See [README.md](./README.md) for local commands and deployment setup.

## Publishing changes

For GeetCode, commit and push verified task changes to GitHub without waiting for a separate deploy request, unless asked to keep them local. Leave unrelated changes out. Pushes to `main` trigger GitHub Pages; verify the live site after product changes.
