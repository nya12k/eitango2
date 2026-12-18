export interface Word {
  id: string;
  word: string;
  meaning: string;
  createdAt: number;
}

export const STORAGE_KEY = "eitango.words.v1";

export const SAMPLE_WORDS: ReadonlyArray<Pick<Word, "word" | "meaning">> = [
  { word: "serendipity", meaning: "思いがけない幸運、偶然の出会い" },
  { word: "resilient", meaning: "回復力のある、粘り強い" },
  { word: "ephemeral", meaning: "つかの間の、はかない" },
  { word: "meticulous", meaning: "細心の注意を払う、几帳面な" },
  { word: "eloquent", meaning: "雄弁な、表現豊かな" },
  { word: "ubiquitous", meaning: "遍在する、どこにでもある" },
];

export function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `w_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

/** Trim whitespace and collapse extra blank lines while keeping line breaks. */
export function cleanText(value: string): string {
  return value
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
    .join("\n");
}

/** Fisher–Yates shuffle on a copy. `random` is injectable for tests. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Shuffle until the order changes, so the button always visibly does something. */
export function shuffleDistinct<T>(items: readonly T[], random: () => number = Math.random): T[] {
  if (items.length < 2) return items.slice();
  let result = shuffle(items, random);
  for (let attempt = 0; attempt < 8; attempt++) {
    const unchanged = result.every((item, i) => item === items[i]);
    if (!unchanged) return result;
    result = shuffle(items, random);
  }
  // Degenerate random source: force a visible change by swapping the first two.
  [result[0], result[1]] = [result[1], result[0]];
  return result;
}

function isWord(value: unknown): value is Word {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.word === "string" &&
    typeof v.meaning === "string" &&
    typeof v.createdAt === "number"
  );
}

function makeSampleWords(): Word[] {
  const now = Date.now();
  return SAMPLE_WORDS.map((sample, i) => ({
    id: createId(),
    word: sample.word,
    meaning: sample.meaning,
    createdAt: now + i,
  }));
}

/** Load words; first visit (no saved key) seeds the sample deck. */
export function loadWords(storage: Pick<Storage, "getItem"> | null = safeStorage()): Word[] {
  if (!storage) return makeSampleWords();
  const raw = storage.getItem(STORAGE_KEY);
  if (raw === null) return makeSampleWords();
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isWord);
  } catch {
    return [];
  }
}

export function saveWords(
  words: Word[],
  storage: Pick<Storage, "setItem"> | null = safeStorage()
): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(words));
  } catch {
    // Storage full or blocked (private mode): keep working in memory.
  }
}

function safeStorage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}
