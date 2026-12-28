type VerseRef = `${number}.${number}`;
type BhagavatamRef = `${number}.${VerseRef}` | `${number}.${VerseRef}-${number}`;

interface Verse {
  ref: string;
  label: string;
  url: string;
  previewRef?: string;
  revisedUrl?: string;
  inPurport?: boolean;
}

interface VerseGroup {
  title: string;
  verses: readonly Verse[];
  note?: string;
}

interface Course {
  title: string;
  description: string;
  groups: readonly VerseGroup[];
  review?: VerseGroup;
}

export const courseIds = ["sastri", "vaibhav"] as const;
export type CourseId = (typeof courseIds)[number];

function gitaVerse(ref: VerseRef): Verse {
  const previewRef = `bg/${ref.replace(".", "/")}`;
  return {
    ref,
    label: `BG ${ref}`,
    previewRef,
    url: `https://vedabase.cc/${previewRef}/`,
    revisedUrl: `https://vedabase.io/en/library/${previewRef}/`,
  };
}

const fullGitaUnits: readonly (readonly VerseRef[])[] = [
  ["2.7", "2.44", "2.13", "2.20", "3.27", "4.2", "4.8", "4.9", "4.34", "5.22", "5.29", "6.47"],
  ["7.5", "7.14", "7.19", "8.5", "8.16", "9.2", "9.4", "9.14", "9.25", "9.26", "9.27", "9.29", "10.8", "10.10"],
  ["13.22", "13.23", "14.26", "15.15", "15.7", "18.54", "18.55", "18.65", "18.66"],
];

function bookVerse(ref: string, label: string): Verse {
  return { ref, label, url: `https://vedabase.cc/${ref}/`, previewRef: ref };
}

const nectarOfDevotion: Verse[] = [
  ...([
    ["1.1.11", "cc/madhya/19/167"],
    ["1.1.12", "cc/madhya/19/170"],
    ["1.2.234", "cc/madhya/17/136"],
  ] as const).map(([ref, previewRef]) => ({
    ref: `nod/${ref}`,
    label: `Nectar of Devotion ${ref}`,
    url: `https://vedabase.cc/${previewRef}/`,
    previewRef,
  })),
  {
    ref: "nod/1.2.255",
    label: "Nectar of Devotion 1.2.255",
    url: "https://vedabase.cc/cc/adi/7/92/",
    inPurport: true,
  },
];

const sastriGroups: readonly VerseGroup[] = [
  ...fullGitaUnits.map((refs, index) => ({
    title: `Unit ${index + 1} - Bhagavad-gita chapters ${index * 6 + 1}-${index * 6 + 6}`,
    verses: refs.map(gitaVerse),
  })),
  {
    title: "Unit 4 - Nectar of Devotion",
    note: "These verses are quoted in Caitanya-caritamrita. For 1.2.255, look in the purport to Adi 7.92.",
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

const vaibhavCantos: readonly (readonly BhagavatamRef[])[] = [
  [
    "1.1.1", "1.1.2", "1.1.3", "1.2.6", "1.2.11", "1.2.13", "1.3.28", "1.5.11",
    "1.7.7", "1.7.10", "1.8.42", "1.11.36", "1.13.10", "1.18.13", "1.18.48", "1.19.16",
  ],
  ["2.1.6", "2.3.10", "2.9.33", "2.9.34", "2.9.35", "2.9.36", "2.10.1"],
  [
    "3.2.20", "3.2.23", "3.7.14", "3.8.2", "3.9.11", "3.9.25", "3.12.2", "3.15.43",
    "3.23.56", "3.25.20", "3.25.21", "3.25.25", "3.28.32", "3.29.11-12", "3.29.13",
    "3.33.6", "3.33.7",
  ],
  [
    "4.3.17", "4.8.34", "4.9.6", "4.9.11", "4.20.23", "4.20.25", "4.22.39", "4.22.47",
    "4.30.33", "4.31.14", "4.31.19",
  ],
  [
    "5.5.1", "5.5.2", "5.5.5", "5.5.8", "5.5.18", "5.6.5", "5.10.17", "5.12.12", "5.18.12",
    "5.19.12", "5.19.24",
  ],
  [
    "6.1.15", "6.1.19", "6.2.14", "6.2.49", "6.3.19", "6.3.27", "6.3.29", "6.11.24",
    "6.11.25", "6.11.26", "6.11.27", "6.14.5", "6.17.28",
  ],
];

export const courses: Readonly<Record<CourseId, Course>> = {
  sastri: {
    title: "Bhakti Sastri",
    description: "All 45 entries from the five-unit syllabus.",
    groups: sastriGroups,
    review: {
      title: "Unit 5 cumulative review",
      note: "All 45 entries in syllabus order, including the six new entries.",
      verses: sastriGroups.flatMap(({ verses }) => verses),
    },
  },
  vaibhav: {
    title: "Bhakti Vaibhav",
    description: "75 entries from Srimad Bhagavatam Cantos 1-6, following Bhagavata Ratnamala.",
    groups: vaibhavCantos.map((refs, index) => ({
      title: `Canto ${index + 1}`,
      verses: refs.map((ref) => bookVerse(`sb/${ref.replaceAll(".", "/")}`, `SB ${ref}`)),
    })),
  },
};
