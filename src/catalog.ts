type VerseRef = `${number}.${number}`;

interface Verse {
  ref: string;
  label: string;
  url: string;
  previewRef?: string;
  revisedUrl?: string;
}

interface VerseGroup {
  title: string;
  verses: readonly Verse[];
  note?: string;
}

interface StudySet {
  title: string;
  description: string;
  groups: readonly VerseGroup[];
  review?: VerseGroup;
  reviewLabel?: string;
}

const syllabus: readonly { unit: number; refs: readonly VerseRef[] }[] = [
  { unit: 1, refs: ["2.7", "2.44", "4.8", "4.9"] },
  { unit: 2, refs: ["2.13", "2.20", "3.27", "5.22", "5.29", "6.47"] },
  {
    unit: 4,
    refs: [
      "7.5", "7.14", "7.19", "8.5", "8.16", "9.2", "9.4", "9.14", "9.25",
      "9.26", "9.27", "9.29", "10.8", "10.10",
    ],
  },
  { unit: 6, refs: ["13.22", "13.23", "14.26", "15.15", "15.7"] },
  { unit: 7, refs: ["4.2", "4.34", "18.54", "18.55", "18.65", "18.66"] },
];

const starterRefs: readonly VerseRef[] = ["2.13", "2.20", "6.47", "9.26", "18.66"];

const versesByRef = new Map(
  syllabus.flatMap(({ refs }) =>
    refs.map((ref) => {
      const previewRef = `bg/${ref.replace(".", "/")}`;
      const verse: Verse = {
        ref,
        label: `BG ${ref}`,
        previewRef,
        url: `https://vedabase.cc/${previewRef}/`,
        revisedUrl: `https://vedabase.io/en/library/${previewRef}/`,
      };
      return [ref, verse] as const;
    }),
  ),
);

function getVerse(ref: VerseRef): Verse {
  const verse = versesByRef.get(ref);
  if (!verse) throw new Error(`Unknown verse reference: ${ref}`);
  return verse;
}

const bhaktiGroups: VerseGroup[] = syllabus.map(({ unit, refs }) => ({
  title: `Unit ${unit}`,
  verses: refs.map(getVerse),
  note: unit === 7 ? "Six new verses. Unit 7 also assesses earlier verses." : undefined,
}));

const starterByChapter = new Map<string, Verse[]>();
for (const ref of starterRefs) {
  const chapter = ref.slice(0, ref.indexOf("."));
  const verses = starterByChapter.get(chapter) ?? [];
  verses.push(getVerse(ref));
  starterByChapter.set(chapter, verses);
}

const starterGroups: VerseGroup[] = [...starterByChapter].map(([chapter, verses]) => ({
  title: `Chapter ${chapter}`,
  verses,
}));

const fullGitaUnits: readonly (readonly VerseRef[])[] = [
  ["2.7", "2.44", "2.13", "2.20", "3.27", "4.2", "4.8", "4.9", "4.34", "5.22", "5.29", "6.47"],
  ["7.5", "7.14", "7.19", "8.5", "8.16", "9.2", "9.4", "9.14", "9.25", "9.26", "9.27", "9.29", "10.8", "10.10"],
  ["13.22", "13.23", "14.26", "15.15", "15.7", "18.54", "18.55", "18.65", "18.66"],
];

function bookVerse(ref: string, label: string): Verse {
  return { ref, label, url: `https://vedabase.cc/${ref}/`, previewRef: ref };
}

const nectarOfDevotion: Verse[] = ["1.1.11", "1.1.12", "1.2.234", "1.2.255"].map((ref) => ({
  ref: `nod/${ref}`,
  label: `Nectar of Devotion ${ref}`,
  url: "https://vedabase.cc/en/library/nod/",
}));

const fullGroups: VerseGroup[] = [
  ...fullGitaUnits.map((refs, index) => ({
    title: `Unit ${index + 1} - Bhagavad-gita chapters ${index * 6 + 1}-${index * 6 + 6}`,
    verses: refs.map(getVerse),
  })),
  {
    title: "Unit 4 - Nectar of Devotion",
    note: "Vedabase.cc links to the book, not these individual references. Use your course materials for the exact verses.",
    verses: nectarOfDevotion,
  },
  {
    title: "Unit 5 - Sri Isopanisad and Nectar of Instruction",
    note: "Six new entries. Unit 5 also assesses all 39 earlier entries.",
    verses: [
      bookVerse("iso/0b", "Sri Isopanisad Invocation"),
      bookVerse("iso/1", "Sri Isopanisad Mantra 1"),
      ...[1, 2, 3, 4].map((verse) => bookVerse(`noi/${verse}`, `Nectar of Instruction Text ${verse}`)),
    ],
  },
];

export const unitSevenReview: VerseGroup = {
  title: "Unit 7 cumulative review",
  note: "All 35 Gita verses in syllabus order, including the six new verses.",
  verses: bhaktiGroups.flatMap(({ verses }) => verses),
};

export const setIds = ["bhakti", "full", "starter"] as const;
export type SetId = (typeof setIds)[number];

export const sets: Record<SetId, StudySet> = {
  bhakti: {
    title: "Bhakti Sastri \u2013 Bhagavad-gita",
    description:
      "Gita portion only, not the full exam list. Mark a verse memorized when you can recite both the Sanskrit and English translation.",
    groups: bhaktiGroups,
    review: unitSevenReview,
    reviewLabel: "Unit 7 review",
  },
  full: {
    title: "Full Bhakti Sastri",
    description: "All 45 entries from the five-unit syllabus. Progress carries over from the Gita-only and Starter sets.",
    groups: fullGroups,
    reviewLabel: "Unit 5 review",
    review: {
      title: "Unit 5 cumulative review",
      note: "All 45 entries in syllabus order, including the six new entries.",
      verses: fullGroups.flatMap(({ verses }) => verses),
    },
  },
  starter: {
    title: "Starter Set",
    description:
      "Five verses for a short practice round, not a separate exam syllabus. Progress counts in all sets that include these verses.",
    groups: starterGroups,
  },
};
