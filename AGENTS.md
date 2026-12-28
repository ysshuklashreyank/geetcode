# GeetCode project context

GeetCode is a Bhagavad-gita memorization tracker inspired by the [NeetCode practice list](https://neetcode.io/practice/practice/neetcode150). Learners choose a set, open a verse on Vedabase, practice, then return to mark it memorized.

Read [PLAN.md](./PLAN.md) before changing the product. It records the MVP, the Bhakti Sastri verse list from the supplied syllabus image, and checks for the first release.

## Current decisions

- Start with a simple, mobile-friendly checklist, not a roadmap graph.
- Launch with **Bhakti Sastri - Bhagavad-gita** and a separate **Starter Set**. The Bhakti Sastri set covers the Gita portion only, not the full exam.
- Link to Vedabase for verse content rather than republishing translations or purports.
- Use Vite, vanilla TypeScript, and plain CSS. Deploy the static build to GitHub Pages from a public `geetcode` repository under the user's personal GitHub account.
- Store progress in browser `localStorage` with no account or cross-device sync in v1. A verse shared by multiple sets has one memorization state.

**Status:** MVP deployed at [GeetCode](https://ysshuklashreyank.github.io/geetcode/). All 35 Vedabase links were checked against their verse page titles. Syllabus provider/version is still unverified.

See [README.md](./README.md) for local commands and deployment setup.
