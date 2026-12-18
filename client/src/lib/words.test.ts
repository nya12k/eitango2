import { describe, expect, it } from "vitest";
import {
  cleanText,
  loadWords,
  saveWords,
  SAMPLE_WORDS,
  shuffle,
  shuffleDistinct,
  STORAGE_KEY,
  type Word,
} from "./words";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => (data.has(key) ? data.get(key)! : null),
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
}

const sample: Word[] = [
  { id: "1", word: "apple", meaning: "りんご", createdAt: 1 },
  { id: "2", word: "banana", meaning: "バナナ", createdAt: 2 },
  { id: "3", word: "cherry", meaning: "さくらんぼ", createdAt: 3 },
  { id: "4", word: "durian", meaning: "ドリアン", createdAt: 4 },
];

describe("shuffle", () => {
  it("returns a permutation without mutating the input", () => {
    const input = sample.slice();
    const result = shuffle(input, () => 0.42);
    expect(result).toHaveLength(input.length);
    expect(new Set(result.map(w => w.id))).toEqual(new Set(input.map(w => w.id)));
    expect(input.map(w => w.id)).toEqual(["1", "2", "3", "4"]);
  });

  it("shuffleDistinct always changes the visible order", () => {
    // A random source that would otherwise return the identity permutation.
    const identity = shuffleDistinct([1, 2, 3], () => 0.999);
    expect(identity).not.toEqual([1, 2, 3]);
    // With a truly varied source the order is also different from the input.
    let seed = 7;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 20; i++) {
      const out = shuffleDistinct([1, 2, 3, 4], random);
      expect(out).not.toEqual([1, 2, 3, 4]);
      expect(out.slice().sort()).toEqual([1, 2, 3, 4]);
    }
  });

  it("handles zero or one item", () => {
    expect(shuffleDistinct([], Math.random)).toEqual([]);
    expect(shuffleDistinct(["only"])).toEqual(["only"]);
  });
});

describe("cleanText", () => {
  it("trims each line and drops blank lines", () => {
    expect(cleanText("  hello  \n\n world \r\n")).toBe("hello\nworld");
  });
});

describe("loadWords / saveWords", () => {
  it("seeds sample words on first visit", () => {
    const words = loadWords(memoryStorage());
    expect(words).toHaveLength(SAMPLE_WORDS.length);
    expect(words.every(w => w.word && w.meaning && w.id)).toBe(true);
  });

  it("keeps an intentionally emptied list empty", () => {
    const storage = memoryStorage();
    saveWords([], storage);
    expect(loadWords(storage)).toEqual([]);
  });

  it("round-trips saved words", () => {
    const storage = memoryStorage();
    saveWords(sample, storage);
    expect(loadWords(storage)).toEqual(sample);
  });

  it("drops corrupted entries instead of crashing", () => {
    expect(loadWords(memoryStorage({ [STORAGE_KEY]: "{not json" }))).toEqual([]);
    const mixed = JSON.stringify([sample[0], { id: 5 }]);
    expect(loadWords(memoryStorage({ [STORAGE_KEY]: mixed }))).toEqual([sample[0]]);
  });

  it("works without storage", () => {
    expect(loadWords(null)).toHaveLength(SAMPLE_WORDS.length);
    expect(() => saveWords(sample, null)).not.toThrow();
  });
});
