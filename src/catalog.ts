type VerseRef = `${number}.${number}`;

interface Verse {
  ref: VerseRef;
  url: string;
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
      const verse: Verse = {
        ref,
        url: `https://vedabase.io/en/library/bg/${ref.replace(".", "/")}/`,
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

export const sets = {
  bhakti: {
    title: "Bhakti Sastri \u2013 Bhagavad-gita",
    description:
      "Gita portion only, not the full exam list. Mark a verse memorized when you can recite both the Sanskrit and English translation.",
    groups: bhaktiGroups,
  },
  starter: {
    title: "Starter Set",
    description:
      "Five verses for a short practice round, not a separate exam syllabus. Your progress counts in both sets.",
    groups: starterGroups,
  },
} satisfies Record<string, StudySet>;

export type SetId = keyof typeof sets;

export const unitSevenReview: VerseGroup = {
  title: "Unit 7 cumulative review",
  note: "All 35 Gita verses in syllabus order, including the six new verses.",
  verses: bhaktiGroups.flatMap(({ verses }) => verses),
};
