import { cleanText, createId, shuffleDistinct } from "@/lib/words";
import { EIKEN_EXPANSION_SETS, EIKEN_SETS } from "@/data/eiken";

export type WordStatus = "new" | "forgotten" | "mastered";
export type BookKind = "custom" | "eiken";

export interface StudyWord {
  id: string;
  word: string;
  meaning: string;
  createdAt: number;
  status: WordStatus;
  reviewCount: number;
  lastReviewedAt?: number;
}

export interface WordBook {
  id: string;
  name: string;
  color: string;
  kind: BookKind;
  words: StudyWord[];
}

export interface Profile {
  name: string;
  goal: string;
  createdAt: number;
}

export interface StudyStats {
  totalStudySeconds: number;
  totalReviewed: number;
  sessions: number;
  lastOpenedAt?: number;
}

export interface StudyAppData {
  version: 3;
  profile: Profile | null;
  books: WordBook[];
  stats: StudyStats;
}

export const APP_STORAGE_KEY = "eitango.study-app.v3";
export const PROFILE_STORAGE_KEY = "eitango.study-profile.v1";
const PREVIOUS_APP_STORAGE_KEY = "eitango.study-app.v2";
export const LEGACY_STORAGE_KEY = "eitango.words.v1";
export const BOOK_COLORS = ["#C6FF3D", "#79D9FF", "#B99CFF", "#FF9B71", "#FF79B7"];
const INDEXED_DB_NAME = "eitango.study-db";
const INDEXED_DB_STORE = "app";

function storage(): Storage | null {
  try { return typeof window !== "undefined" ? window.localStorage : null; } catch { return null; }
}

function profileFromStorage(): Profile | null {
  try {
    const raw = storage()?.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const profile = JSON.parse(raw) as Profile;
    return typeof profile?.name === "string" && typeof profile?.goal === "string" ? profile : null;
  } catch { return null; }
}

function indexedDatabase(): IDBFactory | null {
  try { return typeof indexedDB !== "undefined" ? indexedDB : null; } catch { return null; }
}

function toStudyWord(word: { id?: string; word: string; meaning: string; createdAt?: number; status?: WordStatus; reviewCount?: number; lastReviewedAt?: number }, i = 0): StudyWord {
  return {
    id: word.id || createId(),
    word: cleanText(word.word),
    meaning: cleanText(word.meaning),
    createdAt: word.createdAt || Date.now() + i,
    status: word.status || "new",
    reviewCount: word.reviewCount || 0,
    ...(word.lastReviewedAt ? { lastReviewedAt: word.lastReviewedAt } : {}),
  };
}

function makeBook(name: string, pairs: ReadonlyArray<readonly [string, string]>, kind: BookKind, colorIndex: number): WordBook {
  return {
    id: createId(), name, kind, color: BOOK_COLORS[colorIndex % BOOK_COLORS.length],
    words: pairs.map(([word, meaning], i) => toStudyWord({ word, meaning }, i)),
  };
}

function makeEikenBooks(): WordBook[] {
  return Object.keys(EIKEN_SETS).map((name, i) => makeBook(name, EIKEN_SETS[name], "eiken", i + 1));
}

function mergeEikenExpansions(books: WordBook[]): WordBook[] {
  const defaults = makeEikenBooks();
  const merged = books.map(book => {
    if (book.kind !== "eiken") return book;
    const additions = EIKEN_EXPANSION_SETS[book.name] || [];
    if (!additions.length) return book;
    const existing = new Set(book.words.map(word => word.word));
    const newWords = additions
      .filter(([word]) => !existing.has(word))
      .map(([word, meaning], i) => toStudyWord({ word, meaning }, book.words.length + i));
    return newWords.length ? { ...book, words: [...book.words, ...newWords] } : book;
  });
  const names = new Set(merged.filter(book => book.kind === "eiken").map(book => book.name));
  return [...merged, ...defaults.filter(book => !names.has(book.name))];
}

type PersistedEikenBook = WordBook & { deletedWords?: string[] };

function compactBook(book: WordBook): PersistedEikenBook {
  if (book.kind !== "eiken") return book;
  const baseline = new Map((EIKEN_SETS[book.name] || []).map(([word, meaning]) => [word, meaning]));
  const deletedWords = [...baseline.keys()].filter(word => !book.words.some(item => item.word === word));
  const words = book.words.filter(item => {
    const baselineMeaning = baseline.get(item.word);
    return baselineMeaning === undefined
      || baselineMeaning !== item.meaning
      || item.status !== "new"
      || item.reviewCount !== 0
      || Boolean(item.lastReviewedAt);
  });
  return { ...book, words, ...(deletedWords.length ? { deletedWords } : {}) };
}

function restoreEikenBook(book: PersistedEikenBook, colorIndex: number): WordBook {
  // Data written before compact persistence contains the complete word list.
  if (!Array.isArray(book.deletedWords)) return book;
  const baseline = makeBook(book.name, EIKEN_SETS[book.name] || [], "eiken", colorIndex);
  const deleted = new Set(book.deletedWords);
  const overrides = new Map(book.words.map(word => [word.word, word]));
  const words = baseline.words
    .filter(word => !deleted.has(word.word))
    .map(word => overrides.get(word.word) || word);
  const baselineWords = new Set(baseline.words.map(word => word.word));
  const additions = book.words.filter(word => !baselineWords.has(word.word));
  return { ...baseline, id: book.id, name: book.name, color: book.color, words: [...words, ...additions] };
}

function compactData(data: StudyAppData): StudyAppData {
  return { ...data, books: data.books.map(compactBook) };
}

export function createDefaultData(): StudyAppData {
  const legacy = loadLegacyWords();
  const customPairs: Array<[string, string]> = legacy.length
    ? legacy.map(w => [w.word, w.meaning] as [string, string])
    : [["serendipity", "思いがけない幸運、偶然の出会い"], ["resilient", "回復力のある、粘り強い"], ["ephemeral", "つかの間の、はかない"], ["meticulous", "細心の注意を払う、几帳面な"], ["eloquent", "雄弁な、表現豊かな"], ["ubiquitous", "遍在する、どこにでもある"]];
  return {
    version: 3,
    profile: profileFromStorage(),
    books: [makeBook("マイ単語帳", customPairs, "custom", 0), ...makeEikenBooks()],
    stats: { totalStudySeconds: 0, totalReviewed: 0, sessions: 0 },
  };
}

function loadLegacyWords(): Array<{ id: string; word: string; meaning: string; createdAt: number }> {
  const raw = storage()?.getItem(LEGACY_STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(w => w?.word && w?.meaning) : [];
  } catch { return []; }
}

function isBook(value: unknown): value is WordBook {
  if (!value || typeof value !== "object") return false;
  const v = value as Partial<WordBook>;
  return typeof v.id === "string" && typeof v.name === "string" && Array.isArray(v.words);
}

function normalizeBook(book: WordBook): WordBook {
  return {
    ...book,
    kind: book.kind === "eiken" ? "eiken" : "custom",
    words: book.words.filter(w => w?.word && w?.meaning).map((w, i) => toStudyWord(w, i)),
  };
}

function migratePreviousData(parsed: Partial<StudyAppData>): StudyAppData {
  const previousBooks = Array.isArray(parsed.books) ? parsed.books.filter(isBook).map(normalizeBook) : [];
  const customBooks = previousBooks.filter(book => book.kind === "custom");
  const fallbackCustom = customBooks.length ? customBooks : [makeBook("マイ単語帳", [], "custom", 0)];
  return {
    version: 3,
    profile: parsed.profile && typeof parsed.profile.name === "string" ? parsed.profile : null,
    books: [...fallbackCustom, ...makeEikenBooks()],
    stats: { totalStudySeconds: 0, totalReviewed: 0, sessions: 0, ...parsed.stats },
  };
}

export function loadAppDataAsync(): Promise<StudyAppData | null> {
  const factory = indexedDatabase();
  if (!factory) return Promise.resolve(null);
  return new Promise(resolve => {
    try {
      const request = factory.open(INDEXED_DB_NAME, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(INDEXED_DB_STORE);
      request.onerror = () => resolve(null);
      request.onsuccess = () => {
        try {
          const get = request.result.transaction(INDEXED_DB_STORE, "readonly").objectStore(INDEXED_DB_STORE).get("current");
          get.onerror = () => resolve(null);
          get.onsuccess = () => {
            const value = get.result as StudyAppData | undefined;
            resolve(value?.version === 3 && Array.isArray(value.books) ? value : null);
          };
        } catch { resolve(null); }
      };
    } catch { resolve(null); }
  });
}

function saveToIndexedDb(data: StudyAppData): void {
  const factory = indexedDatabase();
  if (!factory) return;
  try {
    const request = factory.open(INDEXED_DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(INDEXED_DB_STORE);
    request.onsuccess = () => {
      try { request.result.transaction(INDEXED_DB_STORE, "readwrite").objectStore(INDEXED_DB_STORE).put(data, "current"); }
      catch { /* IndexedDB may be disabled or full */ }
    };
  } catch { /* IndexedDB may be disabled */ }
}

export function loadAppData(): StudyAppData {
  const currentRaw = storage()?.getItem(APP_STORAGE_KEY);
  const previousRaw = storage()?.getItem(PREVIOUS_APP_STORAGE_KEY);
  const raw = currentRaw || previousRaw;
  if (!raw) return createDefaultData();
  try {
    const parsed = JSON.parse(raw) as Partial<StudyAppData>;
    const version = (parsed as { version?: number }).version;
    if (version === 3 && Array.isArray(parsed.books)) {
      return {
        version: 3,
        profile: parsed.profile && typeof parsed.profile.name === "string" ? parsed.profile : null,
        books: mergeEikenExpansions(parsed.books.filter(isBook).map(normalizeBook).map((book, i) => book.kind === "eiken" ? restoreEikenBook(book as PersistedEikenBook, i + 1) : book)),
        stats: { totalStudySeconds: 0, totalReviewed: 0, sessions: 0, ...parsed.stats },
      };
    }
    if (version === 2 && Array.isArray(parsed.books)) return migratePreviousData(parsed);
    return createDefaultData();
  } catch { return createDefaultData(); }
}

export function saveAppData(data: StudyAppData): void {
  const compact = JSON.stringify(compactData(data));
  const target = storage();
  try {
    target?.setItem(APP_STORAGE_KEY, compact);
  } catch {
    // Safari can reject replacing a large old value until the old key is removed.
    try { target?.removeItem(APP_STORAGE_KEY); target?.setItem(APP_STORAGE_KEY, compact); } catch { /* use IndexedDB below */ }
  }
  try {
    if (data.profile) target?.setItem(PROFILE_STORAGE_KEY, JSON.stringify(data.profile));
    else target?.removeItem(PROFILE_STORAGE_KEY);
  } catch { /* use IndexedDB below */ }
  saveToIndexedDb(data);
}

export function newWord(word: string, meaning: string): StudyWord | null {
  const w = cleanText(word); const m = cleanText(meaning);
  return w && m ? toStudyWord({ word: w, meaning: m }) : null;
}

export function shuffleWords(words: StudyWord[]): StudyWord[] { return shuffleDistinct(words); }
export { createId, cleanText };
