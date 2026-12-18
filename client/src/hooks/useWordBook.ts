import { useCallback, useEffect, useRef, useState } from "react";
import {
  cleanText,
  createId,
  loadWords,
  saveWords,
  shuffleDistinct,
  type Word,
} from "@/lib/words";

export function useWordBook() {
  const [words, setWords] = useState<Word[]>(() => loadWords());
  const [currentId, setCurrentId] = useState<string | null>(() => null);
  const [flipped, setFlipped] = useState(false);
  const [deckVersion, setDeckVersion] = useState(0);

  // Initialise the cursor from the first loaded word exactly once.
  const initialisedRef = useRef(false);
  if (!initialisedRef.current) {
    initialisedRef.current = true;
    if (words.length > 0) setCurrentId(words[0].id);
  }

  useEffect(() => {
    saveWords(words);
  }, [words]);

  // Keep the cursor valid when words change.
  useEffect(() => {
    if (words.length === 0) {
      if (currentId !== null) setCurrentId(null);
      return;
    }
    if (!currentId || !words.some(w => w.id === currentId)) {
      setCurrentId(words[0].id);
      setFlipped(false);
    }
  }, [words, currentId]);

  const currentIndex = Math.max(
    0,
    words.findIndex(w => w.id === currentId)
  );
  const current = currentId ? words[currentIndex] ?? null : null;

  const showCard = useCallback((id: string) => {
    setCurrentId(id);
    setFlipped(false);
  }, []);

  const goTo = useCallback(
    (index: number) => {
      if (words.length === 0) return;
      const next = ((index % words.length) + words.length) % words.length;
      showCard(words[next].id);
    },
    [words, showCard]
  );

  const next = useCallback(() => goTo(currentIndex + 1), [goTo, currentIndex]);
  const prev = useCallback(() => goTo(currentIndex - 1), [goTo, currentIndex]);
  const flip = useCallback(() => setFlipped(f => !f), []);

  const shuffleDeck = useCallback(() => {
    if (words.length < 2) return;
    const keepId = currentId;
    setWords(prevWords => shuffleDistinct(prevWords));
    setDeckVersion(v => v + 1);
    setFlipped(false);
    setCurrentId(keepId);
  }, [words.length, currentId]);

  const addWord = useCallback((word: string, meaning: string): Word | null => {
    const w = cleanText(word);
    const m = cleanText(meaning);
    if (!w || !m) return null;
    const entry: Word = { id: createId(), word: w, meaning: m, createdAt: Date.now() };
    setWords(prev => {
      if (prev.length === 0) setCurrentId(entry.id);
      return [...prev, entry];
    });
    return entry;
  }, []);

  const updateWord = useCallback((id: string, word: string, meaning: string) => {
    const w = cleanText(word);
    const m = cleanText(meaning);
    if (!w || !m) return false;
    setWords(prev => prev.map(item => (item.id === id ? { ...item, word: w, meaning: m } : item)));
    setFlipped(false);
    return true;
  }, []);

  const deleteWord = useCallback(
    (id: string) => {
      const index = words.findIndex(w => w.id === id);
      const removed = words[index];
      if (!removed) return null;
      const rest = words.filter(w => w.id !== id);
      setWords(rest);
      if (id === currentId) {
        const fallback = rest[Math.min(index, rest.length - 1)];
        setCurrentId(fallback ? fallback.id : null);
        setFlipped(false);
      }
      return { word: removed, index };
    },
    [words, currentId]
  );

  /** Re-insert an undone deletion at its original position. */
  const restoreWord = useCallback((word: Word, index: number) => {
    setWords(prev => {
      if (prev.some(w => w.id === word.id)) return prev;
      const copy = prev.slice();
      copy.splice(Math.min(index, copy.length), 0, word);
      return copy;
    });
    setCurrentId(word.id);
    setFlipped(false);
  }, []);

  const clearAll = useCallback(() => {
    setWords([]);
    setCurrentId(null);
    setFlipped(false);
  }, []);

  return {
    words,
    current,
    currentIndex,
    flipped,
    deckVersion,
    setFlipped,
    flip,
    next,
    prev,
    goTo,
    showCard,
    shuffleDeck,
    addWord,
    updateWord,
    deleteWord,
    restoreWord,
    clearAll,
  };
}
