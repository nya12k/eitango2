import { cleanText, createId, shuffleDistinct } from "@/lib/words";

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
  version: 2;
  profile: Profile | null;
  books: WordBook[];
  stats: StudyStats;
}

export const APP_STORAGE_KEY = "eitango.study-app.v2";
export const LEGACY_STORAGE_KEY = "eitango.words.v1";
export const BOOK_COLORS = ["#C6FF3D", "#79D9FF", "#B99CFF", "#FF9B71", "#FF79B7"];

const EIKEN_SETS: Record<string, ReadonlyArray<[string, string]>> = {
  "英検5級": [
    ["school", "学校"], ["friend", "友達"], ["morning", "朝"], ["usually", "ふつうは、たいてい"],
    ["library", "図書館"], ["favorite", "お気に入りの"], ["practice", "練習する"], ["together", "一緒に"],
  ],
  "英検4級": [
    ["experience", "経験"], ["different", "異なる"], ["important", "重要な"], ["invite", "招待する"],
    ["arrive", "到着する"], ["borrow", "借りる"], ["carefully", "注意深く"], ["future", "未来"],
  ],
  "英検3級": [
    ["environment", "環境"], ["improve", "改善する、向上させる"], ["volunteer", "ボランティア"], ["necessary", "必要な"],
    ["opportunity", "機会"], ["communicate", "意思疎通する"], ["prepare", "準備する"], ["probably", "おそらく"],
  ],
  "英検準2級": [
    ["contribute", "貢献する"], ["efficient", "効率的な"], ["maintain", "維持する"], ["influence", "影響、影響を与える"],
    ["recognize", "認識する"], ["specific", "特定の、具体的な"], ["urban", "都市の"], ["variety", "多様性"],
  ],
  "英検2級": [
    ["substantial", "かなりの、相当な"], ["controversial", "議論を呼ぶ"], ["implement", "実行する"], ["perspective", "視点"],
    ["sustainable", "持続可能な"], ["distinguish", "区別する"], ["consequence", "結果、影響"], ["compel", "強いる"],
  ],
  "英検準1級": [
    ["ambiguous", "あいまいな"], ["coherent", "一貫した、首尾一貫した"], ["inevitable", "避けられない"], ["precedent", "前例"],
    ["allocate", "割り当てる"], ["disrupt", "混乱させる"], ["predominantly", "主に、大部分は"], ["profound", "深い、重大な"],
  ],
  "英検1級": [
    ["mitigate", "和らげる、軽減する"], ["ubiquitous", "どこにでもある"], ["pragmatic", "実用的な、現実的な"], ["scrutinize", "精査する"],
    ["ameliorate", "改善する"], ["disseminate", "広める、普及させる"], ["pervasive", "広がった、浸透した"], ["inadvertently", "不注意にも、意図せず"],
  ],
};

function storage(): Storage | null {
  try { return typeof window !== "undefined" ? window.localStorage : null; } catch { return null; }
}

function toStudyWord(word: { id?: string; word: string; meaning: string; createdAt?: number }, i = 0): StudyWord {
  return {
    id: word.id || createId(),
    word: cleanText(word.word),
    meaning: cleanText(word.meaning),
    createdAt: word.createdAt || Date.now() + i,
    status: "new",
    reviewCount: 0,
  };
}

function makeBook(name: string, pairs: ReadonlyArray<[string, string]>, kind: BookKind, colorIndex: number): WordBook {
  return {
    id: createId(), name, kind, color: BOOK_COLORS[colorIndex % BOOK_COLORS.length],
    words: pairs.map(([word, meaning], i) => toStudyWord({ word, meaning }, i)),
  };
}

export function createDefaultData(): StudyAppData {
  const legacy = loadLegacyWords();
  const customPairs: Array<[string, string]> = legacy.length
    ? legacy.map(w => [w.word, w.meaning] as [string, string])
    : [["serendipity", "思いがけない幸運、偶然の出会い"], ["resilient", "回復力のある、粘り強い"], ["ephemeral", "つかの間の、はかない"], ["meticulous", "細心の注意を払う、几帳面な"], ["eloquent", "雄弁な、表現豊かな"], ["ubiquitous", "遍在する、どこにでもある"]];
  return {
    version: 2,
    profile: null,
    books: [
      makeBook("マイ単語帳", customPairs, "custom", 0),
      ...Object.keys(EIKEN_SETS).map((name, i) => makeBook(name, EIKEN_SETS[name], "eiken", i + 1)),
    ],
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
  const v = value as WordBook;
  return typeof v.id === "string" && typeof v.name === "string" && Array.isArray(v.words);
}

export function loadAppData(): StudyAppData {
  const raw = storage()?.getItem(APP_STORAGE_KEY);
  if (!raw) return createDefaultData();
  try {
    const parsed = JSON.parse(raw) as Partial<StudyAppData>;
    if (parsed.version !== 2 || !Array.isArray(parsed.books)) return createDefaultData();
    return {
      version: 2,
      profile: parsed.profile && typeof parsed.profile.name === "string" ? parsed.profile : null,
      books: parsed.books.filter(isBook).map(book => ({
        ...book,
        words: book.words.filter(w => w?.word && w?.meaning).map((w, i) => ({
          ...toStudyWord(w, i), status: w.status || "new", reviewCount: w.reviewCount || 0,
        })),
      })),
      stats: { totalStudySeconds: 0, totalReviewed: 0, sessions: 0, ...parsed.stats },
    };
  } catch { return createDefaultData(); }
}

export function saveAppData(data: StudyAppData): void {
  try { storage()?.setItem(APP_STORAGE_KEY, JSON.stringify(data)); } catch { /* private mode/full storage */ }
}

export function newWord(word: string, meaning: string): StudyWord | null {
  const w = cleanText(word); const m = cleanText(meaning);
  return w && m ? toStudyWord({ word: w, meaning: m }) : null;
}

export function shuffleWords(words: StudyWord[]): StudyWord[] { return shuffleDistinct(words); }
export { createId, cleanText };
