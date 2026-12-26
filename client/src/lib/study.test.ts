import { afterEach, describe, expect, it, vi } from "vitest";
import {
  APP_STORAGE_KEY,
  createDefaultData,
  loadAppData,
  PROFILE_STORAGE_KEY,
  saveAppData,
} from "./study";

function createMemoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
    clear: () => values.clear(),
    key: (index: number) => [...values.keys()][index] ?? null,
    get length() { return values.size; },
  };
}

describe("study persistence", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("stores built-in Eiken words as a compact diff and restores user state", () => {
    const localStorage = createMemoryStorage();
    vi.stubGlobal("window", { localStorage });

    const data = createDefaultData();
    data.profile = { name: "iPadユーザー", goal: "英検2級", createdAt: 123 };
    const eiken = data.books.find(book => book.kind === "eiken")!;
    const removedWord = eiken.words[1].word;
    eiken.words = eiken.words.filter(word => word.word !== removedWord);
    eiken.words[0] = { ...eiken.words[0], status: "forgotten", reviewCount: 3, lastReviewedAt: 456 };

    saveAppData(data);
    const raw = localStorage.getItem(APP_STORAGE_KEY)!;
    const persisted = JSON.parse(raw);
    const persistedEiken = persisted.books.find((book: { kind: string }) => book.kind === "eiken");

    expect(raw.length).toBeLessThan(200_000);
    expect(persistedEiken.words.length).toBe(1);
    expect(persistedEiken.deletedWords).toContain(removedWord);

    const restored = loadAppData();
    expect(restored.profile?.name).toBe("iPadユーザー");
    const restoredEiken = restored.books.find(book => book.kind === "eiken")!;
    expect(restoredEiken.words.some(word => word.word === removedWord)).toBe(false);
    expect(restoredEiken.words[0].status).toBe("forgotten");
    expect(restoredEiken.words[0].reviewCount).toBe(3);
  });

  it("retries after an old large key is rejected and keeps the profile separately", () => {
    const values = new Map<string, string>([[APP_STORAGE_KEY, "old-large-data"]]);
    let firstWrite = true;
    const localStorage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => {
        if (key === APP_STORAGE_KEY && firstWrite) { firstWrite = false; throw new Error("QuotaExceededError"); }
        values.set(key, value);
      },
      removeItem: (key: string) => { values.delete(key); },
    };
    vi.stubGlobal("window", { localStorage });

    const data = createDefaultData();
    data.profile = { name: "保存確認", goal: "継続", createdAt: 789 };
    saveAppData(data);

    expect(JSON.parse(values.get(APP_STORAGE_KEY)!)).toMatchObject({ profile: data.profile });
    expect(JSON.parse(values.get(PROFILE_STORAGE_KEY)!)).toEqual(data.profile);
  });
});
