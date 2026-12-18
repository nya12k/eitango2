import { useEffect, useRef, useState } from "react";
import { Plus, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Word } from "@/lib/words";

interface WordFormProps {
  editing: Word | null;
  onAdd: (word: string, meaning: string) => void;
  onUpdate: (id: string, word: string, meaning: string) => void;
  onCancelEdit: () => void;
}

export function WordForm({ editing, onAdd, onUpdate, onCancelEdit }: WordFormProps) {
  const [word, setWord] = useState("");
  const [meaning, setMeaning] = useState("");
  const [error, setError] = useState<string | null>(null);
  const wordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) {
      setWord(editing.word);
      setMeaning(editing.meaning);
      setError(null);
      wordRef.current?.focus();
    }
  }, [editing]);

  const canSubmit = word.trim() !== "" && meaning.trim() !== "";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!word.trim() || !meaning.trim()) {
      setError(!word.trim() ? "英単語を入力してください" : "意味を入力してください");
      return;
    }
    if (editing) {
      onUpdate(editing.id, word, meaning);
    } else {
      onAdd(word, meaning);
    }
    setWord("");
    setMeaning("");
    setError(null);
    wordRef.current?.focus();
  };

  const cancel = () => {
    onCancelEdit();
    setWord("");
    setMeaning("");
    setError(null);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-white/10 bg-[#111113] p-4 sm:p-5"
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-bold tracking-wide">
          {editing ? "単語を編集" : "単語を追加"}
        </h2>
        {editing && (
          <span className="truncate rounded-full bg-white/5 px-2.5 py-0.5 text-xs text-white/60">
            編集中: {editing.word}
          </span>
        )}
      </div>

      <div className="space-y-3">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-white/50">英単語</span>
          <Input
            ref={wordRef}
            value={word}
            onChange={e => {
              setWord(e.target.value);
              if (error) setError(null);
            }}
            placeholder="例) resilience"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="next"
            className="h-11 border-white/10 bg-black/40 text-base font-bold placeholder:text-white/25 focus-visible:border-[#C6FF3D]/60"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-white/50">意味</span>
          <Textarea
            value={meaning}
            onChange={e => {
              setMeaning(e.target.value);
              if (error) setError(null);
            }}
            onKeyDown={e => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            placeholder={"例) 回復力、立ち直る力\n複数の意味はカンマや改行で区切れます"}
            rows={2}
            className="min-h-[76px] resize-none border-white/10 bg-black/40 text-base placeholder:text-white/25 focus-visible:border-[#C6FF3D]/60"
          />
        </label>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <Button
          type="submit"
          disabled={!canSubmit && !error}
          className="h-11 flex-1 rounded-xl font-bold disabled:opacity-40"
        >
          {editing ? (
            <>
              <Check className="mr-1.5 h-4 w-4" /> 更新する
            </>
          ) : (
            <>
              <Plus className="mr-1.5 h-4 w-4" /> 追加する
            </>
          )}
        </Button>
        {editing && (
          <Button type="button" variant="ghost" onClick={cancel} className="h-11 rounded-xl">
            <X className="mr-1 h-4 w-4" /> キャンセル
          </Button>
        )}
      </div>

      {error ? (
        <p className="mt-2 text-xs text-[#ff7a7a]" role="alert">
          {error}
        </p>
      ) : (
        !editing && (
          <p className="mt-2 text-xs text-white/35">
            Enterで追加できます（意味欄は Shift + Enter で改行）
          </p>
        )
      )}
    </form>
  );
}
