type VerseRef = `${number}.${number}`;
type GitaRef = VerseRef | `${VerseRef}-${number}`;
type BhagavatamRef = `${number}.${VerseRef}` | `${number}.${VerseRef}-${number}`;

export interface Verse {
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
}

export const courseIds = ["sastri", "vaibhav", "vedanta", "ratnavali", "ratnavali2"] as const;
export type CourseId = (typeof courseIds)[number];

function gitaVerse(ref: GitaRef): Verse {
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

const combinedBhagavatamPages: Partial<Record<BhagavatamRef, BhagavatamRef>> = {
  "8.3.20": "8.3.20-21",
  "9.4.18": "9.4.18-20",
};

function bhagavatamVerse(number: BhagavatamRef): Verse {
  const ref = `sb/${number.replaceAll(".", "/")}`;
  const label = `SB ${number}`;
  const [canto, chapter] = number.split(".");

  if (Number(canto) > 10 || (canto === "10" && Number(chapter) > 13)) {
    return { ref, label, url: `https://vedabase.io/en/library/${ref}/` };
  }

  const combined = combinedBhagavatamPages[number];
  if (combined) {
    return { ref, label, url: `https://vedabase.cc/sb/${combined.replaceAll(".", "/")}/` };
  }

  return bookVerse(ref, label);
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

const vedantaCantos: readonly (readonly BhagavatamRef[])[] = [
  ["7.1.26", "7.5.5", "7.5.30", "7.5.31", "7.5.32", "7.8.17", "7.9.9", "7.9.45", "7.12.1"],
  ["8.3.15", "8.3.17", "8.3.20", "8.7.44", "8.19.24", "8.23.16"],
  ["9.4.18", "9.4.63", "9.19.17", "9.21.12"],
  [
    "10.1.13", "10.1.16", "10.1.58", "10.2.26", "10.2.31", "10.2.32", "10.2.37", "10.5.25",
    "10.6.37-38", "10.8.4", "10.8.45", "10.9.18", "10.9.20", "10.9.21", "10.10.38",
    "10.13.60", "10.14.1", "10.14.4", "10.14.8", "10.14.31", "10.14.32", "10.14.38",
    "10.14.58", "10.21.5", "10.21.18", "10.23.33", "10.30.28", "10.31.9", "10.31.15",
    "10.32.22", "10.38.12", "10.43.17", "10.44.14", "10.44.15", "10.47.61", "10.52.37",
    "10.81.16", "10.82.48", "10.84.13", "10.88.8",
  ],
  [
    "11.2.29", "11.2.35", "11.2.42", "11.3.21", "11.3.30", "11.5.34", "11.5.41", "11.6.46",
    "11.8.31", "11.9.29", "11.14.21", "11.17.27", "11.20.8", "11.20.17", "11.23.57",
  ],
  ["12.3.51", "12.12.50", "12.13.23"],
];

const vedantaCantoNotes: Partial<Record<number, string>> = {
  8: "For SB 8.3.20, practice only the first verse on Vedabase's combined 8.3.20-21 page.",
  9: "For SB 9.4.18, practice only the first verse on Vedabase's combined 9.4.18-20 page.",
};

const ratnavaliLevel1Chapters: readonly (readonly GitaRef[])[] = [
  ["1.1"],
  [
    "2.7", "2.12", "2.13", "2.14", "2.20", "2.22", "2.23", "2.27", "2.40",
    "2.41", "2.44", "2.45", "2.47", "2.56", "2.59", "2.62", "2.63", "2.69",
  ],
  ["3.9", "3.13", "3.14", "3.21", "3.27", "3.37"],
  ["4.1", "4.2", "4.3", "4.7", "4.8", "4.9", "4.11", "4.34"],
  ["5.18", "5.22", "5.29"],
  ["6.6", "6.17", "6.30", "6.34", "6.35", "6.47"],
  ["7.3", "7.4", "7.7", "7.14", "7.15", "7.16", "7.19", "7.20", "7.24", "7.25", "7.26", "7.28"],
  ["8.5", "8.6", "8.7", "8.15", "8.16"],
  [
    "9.2", "9.4", "9.10", "9.11", "9.13", "9.14", "9.22",
    "9.25", "9.26", "9.27", "9.29", "9.30", "9.32", "9.34",
  ],
  ["10.8", "10.9", "10.10", "10.11", "10.12-13"],
  ["11.54"],
  ["12.6-7", "12.13-14"],
  ["13.3", "13.22"],
  ["14.4", "14.18", "14.26"],
  ["15.6", "15.7", "15.15"],
  ["16.23"],
  ["17.15"],
  ["18.54", "18.55", "18.61", "18.65", "18.66", "18.78"],
];

const ratnavaliLevel2Chapters: readonly (readonly GitaRef[])[] = [
  ["1.29", "1.39", "1.40", "1.41"],
  [
    "2.11", "2.15", "2.16", "2.17", "2.18", "2.42-43",
    "2.46", "2.54", "2.55", "2.61", "2.67", "2.70",
  ],
  ["3.5", "3.6", "3.22", "3.30", "3.31", "3.35", "3.36", "3.38", "3.39", "3.42"],
  ["4.5", "4.6", "4.10", "4.13", "4.14", "4.16", "4.17"],
  ["5.10"],
  ["6.1", "6.5", "6.7", "6.26", "6.46"],
  [
    "7.1", "7.2", "7.5", "7.8", "7.9", "7.10", "7.11",
    "7.12", "7.13", "7.17", "7.18", "7.23", "7.27",
  ],
  ["8.9", "8.14", "8.17", "8.18", "8.19", "8.20"],
  ["9.1", "9.3", "9.12", "9.31"],
  ["10.14", "10.41"],
  ["11.33"],
  ["12.1", "12.2", "12.5", "12.8", "12.9", "12.15", "12.16", "12.17", "12.18-19", "12.20"],
  ["13.14", "13.23"],
  ["14.27"],
  ["15.1", "15.5", "15.14", "15.16", "15.17", "15.18", "15.19"],
  ["16.7", "16.8", "16.9", "16.19", "16.20", "16.21"],
  ["17.14", "17.16"],
  ["18.5", "18.42", "18.68", "18.69", "18.73"],
];

function gitaChapterGroups(chapters: readonly (readonly GitaRef[])[]): VerseGroup[] {
  return chapters.map((refs, index) => ({
    title: `Chapter ${index + 1}`,
    verses: refs.map(gitaVerse),
  }));
}

export const courses: Readonly<Record<CourseId, Course>> = {
  sastri: {
    title: "Bhakti Sastri",
    description: "All 45 entries from the five-unit syllabus.",
    groups: sastriGroups,
  },
  vaibhav: {
    title: "Bhakti Vaibhav",
    description: "75 entries from Srimad Bhagavatam Cantos 1-6, following Bhagavata Ratnamala.",
    groups: vaibhavCantos.map((refs, index) => ({
      title: `Canto ${index + 1}`,
      verses: refs.map(bhagavatamVerse),
    })),
  },
  vedanta: {
    title: "Bhakti Vedanta",
    description: "77 entries from Srimad Bhagavatam Cantos 7-12. Later chapters link to Vedabase.io without inline previews.",
    groups: vedantaCantos.map((refs, index) => ({
      title: `Canto ${index + 7}`,
      note: vedantaCantoNotes[index + 7],
      verses: refs.map(bhagavatamVerse),
    })),
  },
  ratnavali: {
    title: "Bhagavad-gita Sloka Ratnavali - Level 1",
    description: "100 verses in 97 entries, grouped by chapter.",
    groups: gitaChapterGroups(ratnavaliLevel1Chapters),
  },
  ratnavali2: {
    title: "Bhagavad-gita Sloka Ratnavali - Level 2",
    description: "100 verses in 98 entries, grouped by chapter.",
    groups: gitaChapterGroups(ratnavaliLevel2Chapters),
  },
};

const recordedGitaRefs = new Set<string>(ratnavaliLevel1Chapters.flat());

/** Recitation recorded for GeetCode, served from the site itself; relative to the page base. */
export function audioUrl({ ref, revisedUrl }: Pick<Verse, "ref" | "revisedUrl">): string | undefined {
  return revisedUrl && recordedGitaRefs.has(ref) ? `audio/ratnavali/${ref}.mp3` : undefined;
}
