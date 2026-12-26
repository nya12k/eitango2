import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BOOK_COLORS, createId, loadAppData, loadAppDataAsync, newWord, saveAppData, shuffleWords,
  type Profile, type StudyAppData, type StudyWord, type WordBook,
} from "@/lib/study";

export type StudyMode = "all" | "forgotten";

export function useStudyApp() {
  const initialData = useRef<StudyAppData | null>(null);
  if (!initialData.current) initialData.current = loadAppData();
  const [data, setData] = useState<StudyAppData>(() => initialData.current!);
  const [storageHydrated, setStorageHydrated] = useState(false);
  const [activeBookId, setActiveBookId] = useState(() => initialData.current!.books[0]?.id ?? "");
  const [mode, setMode] = useState<StudyMode>("all");
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [flipped, setFlipped] = useState(false);
  const sessionStarted = useRef(Date.now());

  const book = data.books.find(item => item.id === activeBookId) ?? data.books[0] ?? null;
  const deck = useMemo(() => {
    if (!book) return [];
    return mode === "forgotten" ? book.words.filter(word => word.status === "forgotten") : book.words;
  }, [book, mode]);
  const currentIndex = Math.max(0, deck.findIndex(word => word.id === currentId));
  const current = deck[currentIndex] ?? deck[0] ?? null;

  useEffect(() => {
    let active = true;
    loadAppDataAsync().then(stored => {
      if (!active) return;
      if (stored) setData(stored);
      setStorageHydrated(true);
    });
    return () => { active = false; };
  }, []);
  useEffect(() => { if (storageHydrated) saveAppData(data); }, [data, storageHydrated]);
  useEffect(() => {
    if (book && !data.books.some(item => item.id === activeBookId)) setActiveBookId(book.id);
  }, [activeBookId, book, data.books]);
  useEffect(() => {
    if (!current || !deck.some(word => word.id === currentId)) {
      setCurrentId(deck[0]?.id ?? null);
      setFlipped(false);
    }
  }, [current, currentId, deck]);

  // Record active study time locally in one-minute increments.
  useEffect(() => {
    const timer = window.setInterval(() => {
      setData(previous => ({
        ...previous,
        stats: { ...previous.stats, totalStudySeconds: previous.stats.totalStudySeconds + 60 },
      }));
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const chooseBook = useCallback((id: string) => {
    setActiveBookId(id); setMode("all"); setCurrentId(null); setFlipped(false);
  }, []);
  const goTo = useCallback((index: number) => {
    if (!deck.length) return;
    const nextIndex = ((index % deck.length) + deck.length) % deck.length;
    setCurrentId(deck[nextIndex].id); setFlipped(false);
  }, [deck]);
  const next = useCallback(() => goTo(currentIndex + 1), [currentIndex, goTo]);
  const prev = useCallback(() => goTo(currentIndex - 1), [currentIndex, goTo]);
  const flip = useCallback(() => setFlipped(value => !value), []);
  const shuffle = useCallback(() => {
    if (!book || book.words.length < 2) return;
    setData(previous => ({ ...previous, books: previous.books.map(item => item.id === book.id ? { ...item, words: shuffleWords(item.words) } : item) }));
    setFlipped(false);
  }, [book]);

  const reviewCurrent = useCallback((status: "forgotten" | "mastered") => {
    if (!book || !current) return;
    const nextWord: StudyWord = { ...current, status, reviewCount: current.reviewCount + 1, lastReviewedAt: Date.now() };
    const reviewedIndex = deck.findIndex(word => word.id === current.id);
    const nextId = deck.length > 1 && reviewedIndex >= 0 ? deck[(reviewedIndex + 1) % deck.length]?.id ?? null : null;
    setData(previous => ({
      ...previous,
      books: previous.books.map(item => item.id === book.id ? { ...item, words: item.words.map(word => word.id === current.id ? nextWord : word) } : item),
      stats: { ...previous.stats, totalReviewed: previous.stats.totalReviewed + 1 },
    }));
    setFlipped(false);
    setCurrentId(nextId);
  }, [book, current, deck]);

  const addWord = useCallback((word: string, meaning: string) => {
    if (!book) return false;
    const entry = newWord(word, meaning); if (!entry) return false;
    setData(previous => ({ ...previous, books: previous.books.map(item => item.id === book.id ? { ...item, words: [...item.words, entry] } : item) }));
    setCurrentId(entry.id); setMode("all"); setFlipped(false); return true;
  }, [book]);
  const updateWord = useCallback((id: string, word: string, meaning: string) => {
    if (!book) return false;
    const entry = newWord(word, meaning); if (!entry) return false;
    setData(previous => ({ ...previous, books: previous.books.map(item => item.id === book.id ? { ...item, words: item.words.map(existing => existing.id === id ? { ...existing, word: entry.word, meaning: entry.meaning } : existing) } : item) }));
    return true;
  }, [book]);
  const deleteWord = useCallback((id: string) => {
    if (!book) return;
    const deletingCurrent = current?.id === id;
    const deletedIndex = deck.findIndex(word => word.id === id);
    const nextId = deck.length > 1 && deletedIndex >= 0 ? deck[(deletedIndex + 1) % deck.length]?.id ?? null : null;
    setData(previous => ({ ...previous, books: previous.books.map(item => item.id === book.id ? { ...item, words: item.words.filter(word => word.id !== id) } : item) }));
    if (deletingCurrent) setCurrentId(nextId);
  }, [book, current, deck]);
  const createBook = useCallback((name: string) => {
    const trimmed = name.trim(); if (!trimmed) return false;
    const created: WordBook = { id: createId(), name: trimmed, kind: "custom", color: BOOK_COLORS[data.books.length % BOOK_COLORS.length], words: [] };
    setData(previous => ({ ...previous, books: [...previous.books, created] }));
    setActiveBookId(created.id); setMode("all"); setCurrentId(null); return true;
  }, [data.books.length]);
  const deleteBook = useCallback((id: string) => {
    if (data.books.length <= 1 || data.books.find(item => item.id === id)?.kind === "eiken") return false;
    const remaining = data.books.filter(item => item.id !== id);
    setData(previous => ({ ...previous, books: remaining }));
    setActiveBookId(remaining[0]?.id ?? ""); setCurrentId(null); return true;
  }, [data.books]);
  const saveProfile = useCallback((profile: Omit<Profile, "createdAt">) => {
    setData(previous => ({ ...previous, profile: { ...profile, createdAt: previous.profile?.createdAt ?? Date.now() }, stats: { ...previous.stats, sessions: previous.stats.sessions + 1, lastOpenedAt: Date.now() } }));
  }, []);
  const updateProfile = useCallback((profile: Omit<Profile, "createdAt">) => {
    setData(previous => ({ ...previous, profile: { ...profile, createdAt: previous.profile?.createdAt ?? Date.now() } }));
  }, []);

  const forgottenCount = book?.words.filter(word => word.status === "forgotten").length ?? 0;
  return {
    data, profile: data.profile, stats: data.stats, books: data.books, book, deck, current, currentIndex,
    activeBookId, mode, flipped, forgottenCount, setMode, setFlipped,
    chooseBook, goTo, next, prev, flip, shuffle, reviewCurrent, addWord, updateWord, deleteWord,
    createBook, deleteBook, saveProfile, updateProfile,
  };
}

export function formatStudyTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600); const minutes = Math.floor((seconds % 3600) / 60);
  return hours > 0 ? `${hours}時間${minutes}分` : `${minutes}分`;
}
