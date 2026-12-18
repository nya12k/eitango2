import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw, Shuffle, Trash2, Undo2, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { Flashcard } from "@/components/Flashcard";
import { WordForm } from "@/components/WordForm";
import { WordList, speak } from "@/components/WordList";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useWordBook } from "@/hooks/useWordBook";
import { cn } from "@/lib/utils";
import type { Word } from "@/lib/words";

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || target.isContentEditable;
}

export default function Home() {
  const book = useWordBook();
  const [editing, setEditing] = useState<Word | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const {
    words,
    current,
    currentIndex,
    flipped,
    flip,
    next,
    prev,
    showCard,
    shuffleDeck,
    addWord,
    updateWord,
    deleteWord,
    restoreWord,
    clearAll,
  } = book;

  // Keyboard: ← → to move, Space to flip.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target) || confirmClear) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        prev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        next();
      } else if (e.key === " " && !e.repeat) {
        if ((e.target as HTMLElement | null)?.closest("button")) return;
        e.preventDefault();
        flip();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prev, next, flip, confirmClear]);

  const handleAdd = useCallback(
    (word: string, meaning: string) => {
      const entry = addWord(word, meaning);
      if (entry) {
        showCard(entry.id);
        toast.success(`「${entry.word}」を追加しました`);
        // On phones the card sits above the form; bring it into view after adding.
        if (window.matchMedia("(max-width: 1023px)").matches) {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      }
    },
    [addWord, showCard]
  );

  const handleUpdate = useCallback(
    (id: string, word: string, meaning: string) => {
      if (updateWord(id, word, meaning)) {
        setEditing(null);
        toast.success("更新しました");
      }
    },
    [updateWord]
  );

  const handleDelete = useCallback(
    (id: string) => {
      const removed = deleteWord(id);
      if (!removed) return;
      if (editing?.id === id) setEditing(null);
      toast(`「${removed.word.word}」を削除しました`, {
        action: {
          label: (
            <span className="inline-flex items-center gap-1">
              <Undo2 className="h-3.5 w-3.5" /> 元に戻す
            </span>
          ),
          onClick: () => restoreWord(removed.word, removed.index),
        },
        duration: 5000,
      });
    },
    [deleteWord, editing, restoreWord]
  );

  const handleShuffle = useCallback(() => {
    if (words.length < 2) return;
    shuffleDeck();
    toast("カードをシャッフルしました");
  }, [shuffleDeck, words.length]);

  const progress = words.length > 0 ? ((currentIndex + 1) / words.length) * 100 : 0;

  return (
    <div className="stage-bg grain relative min-h-screen">
      <div className="relative z-10 mx-auto max-w-6xl px-4 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-6 lg:px-8">
        {/* Header */}
        <header className="flex items-center justify-between py-5 sm:py-7">
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black tracking-tight sm:text-[28px]">eitango</span>
            <span className="h-1.5 w-1.5 translate-y-[-2px] rounded-full bg-[#C6FF3D]" />
            <span className="hidden text-sm text-white/40 sm:inline">英単語カード</span>
          </div>
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-sm text-white/60 tabular-nums">
            <span className="font-bold text-white">{words.length}</span> 語
          </span>
        </header>

        <main className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-10">
          {/* Card stage */}
          <section aria-label="単語カード" className="order-1 lg:sticky lg:top-6 lg:self-start">
            {current ? (
              <>
                <div className="mb-5 flex items-center gap-3">
                  <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-[#C6FF3D] transition-[width] duration-500"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <span className="w-16 text-right text-sm text-white/50 tabular-nums">
                    <span className="font-bold text-white">{currentIndex + 1}</span> / {words.length}
                  </span>
                </div>

                <Flashcard
                  word={current}
                  flipped={flipped}
                  onFlip={flip}
                  deckSize={words.length}
                />

                <div className="mt-8 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                  <Button
                    variant="secondary"
                    onClick={prev}
                    className="h-12 rounded-xl bg-white/[0.06] text-sm font-bold hover:bg-white/10"
                  >
                    <ChevronLeft className="mr-1 h-4 w-4" /> 前へ
                  </Button>
                  <Button
                    onClick={handleShuffle}
                    disabled={words.length < 2}
                    className="h-12 rounded-xl px-5 text-sm font-bold disabled:opacity-40"
                    title="カードの順番をランダムにする"
                  >
                    <Shuffle className="mr-1.5 h-4 w-4" /> シャッフル
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={next}
                    className="h-12 rounded-xl bg-white/[0.06] text-sm font-bold hover:bg-white/10"
                  >
                    次へ <ChevronRight className="ml-1 h-4 w-4" />
                  </Button>
                </div>

                <div className="mt-3 flex items-center justify-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={flip}
                    className="text-white/60 hover:text-white"
                  >
                    <RotateCcw className="mr-1 h-3.5 w-3.5" />
                    {flipped ? "英単語に戻す" : "意味を見る"}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => speak(current.word)}
                    className="text-white/60 hover:text-white"
                  >
                    <Volume2 className="mr-1 h-3.5 w-3.5" /> 発音
                  </Button>
                </div>

                <p className="mt-4 hidden text-center text-xs text-white/30 lg:block">
                  <Key>←</Key> <Key>→</Key> でカード移動　<Key>Space</Key> でめくる　カードをタップしてもめくれます
                </p>
              </>
            ) : (
              <EmptyStage />
            )}
          </section>

          {/* Side panel: form + list */}
          <section className="order-2 space-y-6 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto lg:pr-1">
            <WordForm
              editing={editing}
              onAdd={handleAdd}
              onUpdate={handleUpdate}
              onCancelEdit={() => setEditing(null)}
            />

            <div>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold tracking-wide">
                  単語リスト
                  <span className="ml-2 font-normal text-white/40">{words.length}</span>
                </h2>
                {words.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-white/40 transition-colors hover:bg-[#ff5c5c]/10 hover:text-[#ff7a7a]"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> すべて削除
                  </button>
                )}
              </div>

              {words.length > 0 ? (
                <WordList
                  words={words}
                  currentId={current?.id ?? null}
                  onSelect={showCard}
                  onEdit={w => {
                    setEditing(w);
                    showCard(w.id);
                  }}
                  onDelete={handleDelete}
                />
              ) : (
                <div className="rounded-2xl border border-dashed border-white/10 px-4 py-10 text-center text-sm text-white/40">
                  まだ単語がありません。
                  <br />
                  上のフォームから追加してください。
                </div>
              )}
            </div>
          </section>
        </main>
      </div>

      <AlertDialog open={confirmClear} onOpenChange={setConfirmClear}>
        <AlertDialogContent className="border-white/10 bg-[#161618]">
          <AlertDialogHeader>
            <AlertDialogTitle>すべての単語を削除しますか？</AlertDialogTitle>
            <AlertDialogDescription className="text-white/60">
              {words.length}語の単語とカードが削除されます。この操作は元に戻せません。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-white/10 bg-transparent hover:bg-white/10">
              キャンセル
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                clearAll();
                setEditing(null);
                toast("すべての単語を削除しました");
              }}
              className={cn("bg-[#ff5c5c] font-bold text-white hover:bg-[#ff4747]")}
            >
              すべて削除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function EmptyStage() {
  return (
    <div className="flex aspect-[16/10] max-h-[56vh] w-full flex-col items-center justify-center rounded-3xl border border-dashed border-white/15 bg-white/[0.02] p-8 text-center">
      <div className="relative mb-6 h-20 w-16">
        <div className="absolute inset-0 -rotate-6 rounded-xl border border-white/10 bg-[#121214]" />
        <div className="absolute inset-0 rotate-3 rounded-xl border border-white/10 bg-[#1a1a1d]" />
      </div>
      <p className="text-lg font-bold">最初の単語を追加しましょう</p>
      <p className="mt-2 max-w-xs text-sm text-white/45">
        右のフォーム（スマホでは下のフォーム）に英単語と意味を入力すると、ここにカードが表示されます。
      </p>
    </div>
  );
}

function Key({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="mx-0.5 inline-flex min-w-6 items-center justify-center rounded-md border border-white/15 bg-white/[0.06] px-1.5 py-0.5 font-sans text-[11px] text-white/60">
      {children}
    </kbd>
  );
}
