import { Pencil, Trash2, Volume2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Word } from "@/lib/words";

interface WordListProps {
  words: Word[];
  currentId: string | null;
  onSelect: (id: string) => void;
  onEdit: (word: Word) => void;
  onDelete: (id: string) => void;
}

export function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  utterance.rate = 0.9;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

export function WordList({ words, currentId, onSelect, onEdit, onDelete }: WordListProps) {
  return (
    <ul className="space-y-1.5">
      {words.map((w, index) => {
        const active = w.id === currentId;
        return (
          <li
            key={w.id}
            className={cn(
              "group flex items-center gap-2 rounded-xl border px-3 py-2.5 transition-colors",
              active
                ? "border-[#C6FF3D]/40 bg-[#C6FF3D]/[0.06]"
                : "border-transparent bg-white/[0.03] hover:bg-white/[0.06]"
            )}
          >
            <button
              type="button"
              onClick={() => onSelect(w.id)}
              className="flex min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6FF3D]/60 rounded-lg"
              aria-label={`${w.word} のカードを表示`}
            >
              <span
                className={cn(
                  "w-7 shrink-0 text-right font-mono text-xs tabular-nums",
                  active ? "text-[#C6FF3D]" : "text-white/30"
                )}
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[15px] font-bold leading-tight">{w.word}</span>
                <span className="block truncate text-xs text-white/45">
                  {w.meaning.replace(/\n/g, " / ")}
                </span>
              </span>
            </button>
            <div className="flex shrink-0 items-center gap-0.5">
              <IconButton label="発音を聞く" onClick={() => speak(w.word)}>
                <Volume2 className="h-4 w-4" />
              </IconButton>
              <IconButton label="編集" onClick={() => onEdit(w)}>
                <Pencil className="h-4 w-4" />
              </IconButton>
              <IconButton label="削除" onClick={() => onDelete(w.id)} danger>
                <Trash2 className="h-4 w-4" />
              </IconButton>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function IconButton({
  label,
  onClick,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/50 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6FF3D]/60",
        danger && "hover:bg-[#ff5c5c]/15 hover:text-[#ff7a7a]"
      )}
    >
      {children}
    </button>
  );
}
