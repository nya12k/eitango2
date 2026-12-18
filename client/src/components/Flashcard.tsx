import { useRef } from "react";
import { cn } from "@/lib/utils";
import type { StudyWord } from "@/lib/study";

interface FlashcardProps {
  word: StudyWord;
  flipped: boolean;
  onFlip: () => void;
  onPrevious: () => void;
  onNext: () => void;
  deckSize: number;
}

/** A tap-to-flip card. Front shows the English word, back shows the meaning. */
export function Flashcard({ word, flipped, onFlip, onPrevious, onNext, deckSize }: FlashcardProps) {
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const suppressClick = useRef(false);
  const stackCount = Math.min(deckSize - 1, 3);
  const len = word.word.length;
  const sizeKey = len > 20 ? "xlong" : len > 13 ? "long" : len > 8 ? "medium" : "short";

  return (
    <div className="relative w-full" style={{ aspectRatio: "16 / 10", maxHeight: "56vh" }}>
      {/* Stacked deck edges behind the card */}
      {Array.from({ length: stackCount }).map((_, i) => {
        const depth = stackCount - i;
        return (
          <div
            key={depth}
            aria-hidden
            className="stack-card -translate-x-1/2"
            style={{
              width: "94%",
              transform: `translateX(-50%) translateY(${depth * 10}px) scale(${1 - depth * 0.025})`,
              opacity: 1 - depth * 0.22,
              zIndex: 0,
            }}
          />
        );
      })}

      <button
        type="button"
        onPointerDown={event => {
          pointerStart.current = { x: event.clientX, y: event.clientY };
          suppressClick.current = false;
        }}
        onPointerUp={event => {
          if (!pointerStart.current) return;
          const deltaX = event.clientX - pointerStart.current.x;
          const deltaY = event.clientY - pointerStart.current.y;
          pointerStart.current = null;
          if (Math.abs(deltaX) < 48 || Math.abs(deltaX) < Math.abs(deltaY)) return;
          suppressClick.current = true;
          if (deltaX > 0) onPrevious();
          else onNext();
        }}
        onPointerCancel={() => { pointerStart.current = null; }}
        onClick={() => {
          if (suppressClick.current) { suppressClick.current = false; return; }
          onFlip();
        }}
        aria-label={flipped ? "意味を表示中。タップして英単語に戻す" : "英単語を表示中。タップして意味を見る"}
        className="card-perspective card-enter relative z-10 block h-full w-full touch-pan-y text-left focus-visible:outline-none"
        key={word.id}
      >
        <div className={cn("card-inner", flipped && "is-flipped")}>
          {/* Front */}
          <div className="card-face bg-[#F4F4F2] text-[#0A0A0B] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)]">
            <div className="flex h-full flex-col justify-between p-6 sm:p-10">
              <div className="flex items-center justify-between text-[11px] font-medium tracking-[0.2em] text-black/50">
                <span>ENGLISH</span>
                <span>表面</span>
              </div>
              <div className="card-word-box min-w-0">
                <p
                  className="card-word font-black leading-[1.05] tracking-tight"
                  data-len={sizeKey}
                >
                  {word.word}
                </p>
              </div>
              <p className="flex items-center gap-2 text-sm text-black/50">
                <span className="inline-block h-2 w-2 rounded-full bg-[#C6FF3D] ring-1 ring-black/20" />
                タップして意味を見る
              </p>
            </div>
          </div>

          {/* Back */}
          <div className="card-back card-face bg-[#151517] text-[#F4F4F2] ring-1 ring-white/10 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)]">
            <div className="flex h-full flex-col justify-between p-6 sm:p-10">
              <div className="flex items-center justify-between text-[11px] font-medium tracking-[0.2em] text-white/40">
                <span className="max-w-[60%] truncate normal-case tracking-normal text-white/60">
                  {word.word}
                </span>
                <span>意味</span>
              </div>
              <div className="min-h-0 overflow-y-auto py-2">
                <p
                  className={cn(
                    "whitespace-pre-line font-bold leading-snug",
                    word.meaning.length > 60
                      ? "text-xl sm:text-2xl"
                      : word.meaning.length > 28
                        ? "text-2xl sm:text-4xl"
                        : "text-3xl sm:text-5xl"
                  )}
                >
                  {word.meaning}
                </p>
              </div>
              <p className="flex items-center gap-2 text-sm text-white/40">
                <span className="inline-block h-2 w-2 rounded-full bg-[#C6FF3D]" />
                タップして英単語に戻る
              </p>
            </div>
          </div>
        </div>
      </button>
    </div>
  );
}
