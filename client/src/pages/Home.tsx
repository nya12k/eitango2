import { useEffect, useMemo, useState } from "react";
import { BarChart3, BookOpen, Check, CircleHelp, Clock3, Edit3, Flame, MousePointer2, Plus, Settings2, Shuffle, Sparkles, Trash2, Volume2, X } from "lucide-react";
import { toast } from "sonner";
import { Flashcard } from "@/components/Flashcard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatStudyTime, useStudyApp } from "@/hooks/useStudyApp";
import type { StudyWord, WordBook } from "@/lib/study";
import { cn } from "@/lib/utils";

const TUTORIAL_DISMISSED_KEY = "eitango.tutorial.dismissed.v1";

function tutorialWasDismissed() {
  try { return window.localStorage.getItem(TUTORIAL_DISMISSED_KEY) === "1"; } catch { return false; }
}

function markTutorialDismissed() {
  try { window.localStorage.setItem(TUTORIAL_DISMISSED_KEY, "1"); } catch { /* private mode */ }
}

export default function Home() {
  const app = useStudyApp();
  const [tab, setTab] = useState<"study" | "books" | "stats">("study");
  const [showBookCreator, setShowBookCreator] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [editing, setEditing] = useState<StudyWord | null>(null);
  const [confirmDeleteWord, setConfirmDeleteWord] = useState<StudyWord | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<WordBook | null>(null);
  const [newWord, setNewWord] = useState("");
  const [newMeaning, setNewMeaning] = useState("");
  const [showTutorial, setShowTutorial] = useState(false);

  useEffect(() => {
    if (app.profile && !tutorialWasDismissed()) setShowTutorial(true);
  }, [app.profile]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (["INPUT", "TEXTAREA"].includes(target.tagName) || !app.profile || tab !== "study") return;
      if (event.key === " " && !event.repeat) { event.preventDefault(); app.flip(); }
      if (event.key === "ArrowLeft" && !event.repeat) { event.preventDefault(); app.prev(); }
      if (event.key === "ArrowRight" && !event.repeat) { event.preventDefault(); app.next(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [app, tab]);

  const addWord = () => {
    if (!app.addWord(newWord, newMeaning)) { toast.error("英単語と意味を入力してください"); return; }
    setNewWord(""); setNewMeaning(""); toast.success("単語を追加しました");
  };
  const forgottenInAll = useMemo(() => app.book?.words.filter(w => w.status === "forgotten").length ?? 0, [app.book]);

  if (!app.profile) return <ProfileSetup onSave={app.saveProfile} />;

  return (
    <div className="stage-bg grain min-h-screen">
      <div className="relative z-10 mx-auto max-w-6xl px-4 pb-12 sm:px-6 lg:px-8">
        <header className="flex items-center justify-between py-5 sm:py-7">
          <button type="button" onClick={() => setTab("study")} className="flex items-baseline gap-2 text-left">
            <span className="text-2xl font-black tracking-tight">eitango</span><span className="h-1.5 w-1.5 translate-y-[-2px] rounded-full bg-[#C6FF3D]" />
            <span className="hidden text-sm text-white/40 sm:inline">{app.profile.name}さんの単語帳</span>
          </button>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setShowTutorial(true)} className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-sm text-white/65 hover:bg-white/[0.08] hover:text-white" aria-label="使い方を開く">
              <CircleHelp className="h-4 w-4" /><span className="hidden sm:inline">使い方</span>
            </button>
            <button type="button" onClick={() => setShowProfile(true)} className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-sm hover:bg-white/[0.08]">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-[#C6FF3D] text-xs font-black text-black">{app.profile.name.slice(0, 1)}</span>{app.profile.name}
            </button>
          </div>
        </header>

        <nav className="mb-7 flex max-w-md gap-1 rounded-2xl border border-white/10 bg-[#111113] p-1" aria-label="メインメニュー">
          <NavButton active={tab === "study"} onClick={() => setTab("study")} icon={<Sparkles />} label="学習" />
          <NavButton active={tab === "books"} onClick={() => setTab("books")} icon={<BookOpen />} label="単語帳" badge={app.books.length} />
          <NavButton active={tab === "stats"} onClick={() => setTab("stats")} icon={<BarChart3 />} label="記録" />
        </nav>

        {tab === "study" && (
          <StudyView app={app} forgottenInAll={forgottenInAll} onEdit={setEditing} onDelete={setConfirmDeleteWord} />
        )}
        {tab === "books" && (
          <BooksView app={app} onCreate={() => setShowBookCreator(true)} onDelete={setConfirmDelete} />
        )}
        {tab === "stats" && <StatsView app={app} onEdit={() => setShowProfile(true)} />}

        {tab === "study" && (
          <section className="mx-auto mt-8 max-w-6xl rounded-2xl border border-white/10 bg-[#111113] p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-bold">単語を追加</h2><span className="text-xs text-white/40">{app.book?.name}</span></div>
            <div className="grid gap-3 sm:grid-cols-[1fr_1.5fr_auto]">
              <Input value={newWord} onChange={e => setNewWord(e.target.value)} placeholder="英単語" className="h-11 border-white/10 bg-black/40" />
              <Textarea value={newMeaning} onChange={e => setNewMeaning(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); addWord(); } }} placeholder="意味（Enterで追加、Shift + Enterで改行）" rows={1} className="min-h-11 resize-none border-white/10 bg-black/40" />
              <Button onClick={addWord} className="h-11 rounded-xl font-bold"><Plus className="mr-1.5 h-4 w-4" />追加</Button>
            </div>
          </section>
        )}
      </div>

      {showBookCreator && <BookCreator onClose={() => setShowBookCreator(false)} onCreate={name => { app.createBook(name); setShowBookCreator(false); toast.success("単語帳を作成しました"); }} />}
      {showProfile && <ProfileEditor profile={app.profile} onClose={() => setShowProfile(false)} onSave={profile => { app.updateProfile(profile); setShowProfile(false); toast.success("プロフィールを更新しました"); }} />}
      {showTutorial && <Tutorial onClose={() => { markTutorialDismissed(); setShowTutorial(false); }} />}
      {confirmDelete && <ConfirmDelete book={confirmDelete} onClose={() => setConfirmDelete(null)} onConfirm={() => { app.deleteBook(confirmDelete.id); setConfirmDelete(null); toast("単語帳を削除しました"); }} />}
      {editing && <WordEditor word={editing} onClose={() => setEditing(null)} onSave={(word, meaning) => { app.updateWord(editing.id, word, meaning); setEditing(null); toast.success("単語を更新しました"); }} />}
      {confirmDeleteWord && <ConfirmDeleteWord word={confirmDeleteWord} onClose={() => setConfirmDeleteWord(null)} onConfirm={() => { app.deleteWord(confirmDeleteWord.id); setConfirmDeleteWord(null); toast("単語を削除しました"); }} />}
    </div>
  );
}

function StudyView({ app, forgottenInAll, onEdit, onDelete }: { app: ReturnType<typeof useStudyApp>; forgottenInAll: number; onEdit: (word: StudyWord) => void; onDelete: (word: StudyWord) => void }) {
  const { current, deck, currentIndex, flipped, book, mode } = app;
  const progress = deck.length ? ((currentIndex + 1) / deck.length) * 100 : 0;
  return (
    <main className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-10">
      <section aria-label="学習カード" className="min-w-0">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <BookPicker books={app.books} activeId={app.activeBookId} onChange={app.chooseBook} />
          <Button variant="ghost" size="icon" onClick={app.shuffle} title="出題順をシャッフル" aria-label="出題順をシャッフル" className="h-11 w-11 rounded-xl border border-white/10 bg-[#111113] text-white/55 hover:bg-white/[0.08] hover:text-white"><Shuffle className="h-4 w-4" /></Button>
          <div className="ml-auto flex rounded-xl border border-white/10 bg-[#111113] p-1">
            <ModeButton active={mode === "all"} onClick={() => app.setMode("all")} label="すべて" />
            <ModeButton active={mode === "forgotten"} onClick={() => app.setMode("forgotten")} label={`覚えていない${forgottenInAll ? ` ${forgottenInAll}` : ""}`} />
          </div>
        </div>
        {current ? <>
          <div className="mb-5 flex items-center gap-3"><div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#C6FF3D] transition-all" style={{ width: `${progress}%` }} /></div><span className="text-sm text-white/50"><b className="text-white">{currentIndex + 1}</b> / {deck.length}</span></div>
          <Flashcard word={current} flipped={flipped} onFlip={app.flip} onPrevious={app.prev} onNext={app.next} deckSize={deck.length} />
          <div className="mt-6 rounded-2xl border border-white/10 bg-[#111113] p-3 sm:p-4"><p className="mb-3 text-center text-xs text-white/40">判定すると自動で次のカードへ進みます</p><div className="grid grid-cols-2 gap-2"><Button variant="secondary" onClick={() => app.reviewCurrent("forgotten")} className="h-12 rounded-xl border-[#D5B3FF]/20 bg-[#D5B3FF]/[0.09] font-bold text-[#DCC2FF] hover:bg-[#D5B3FF]/15"><CircleHelp className="mr-1.5 h-4 w-4" />覚えていない</Button><Button onClick={() => app.reviewCurrent("mastered")} className="h-12 rounded-xl bg-[#C6FF3D] font-bold text-black hover:bg-[#D4FF72]"><Check className="mr-1.5 h-4 w-4" />覚えた</Button></div></div>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1"><Button variant="ghost" size="sm" onClick={() => speak(current.word)} className="text-white/55"><Volume2 className="mr-1 h-4 w-4" />発音</Button><p className="text-xs text-white/30"><kbd>←</kbd> <kbd>→</kbd> 移動　<kbd>Space</kbd> めくる　左右スワイプでも移動</p></div>
        </> : <EmptyStudy mode={mode} book={book} />}
      </section>
      <aside className="rounded-2xl border border-white/10 bg-[#111113] p-4 lg:sticky lg:top-5 lg:self-start"><div className="mb-4 flex items-center justify-between"><div><h2 className="text-sm font-bold">{book?.name ?? "単語帳"}</h2><p className="mt-1 text-xs text-white/35">単語一覧・クリックで移動</p></div><span className="text-xs text-white/40">{book?.words.length ?? 0}語</span></div>{book?.words.length ? <div className="max-h-[min(62vh,620px)] space-y-1.5 overflow-y-auto pr-1">{book.words.map(word => <WordRow key={word.id} word={word} active={current?.id === word.id} onSelect={() => { app.setMode("all"); app.goTo(app.book?.words.findIndex(item => item.id === word.id) ?? 0); }} onEdit={() => onEdit(word)} onDelete={() => onDelete(word)} />)}</div> : <p className="py-8 text-center text-sm text-white/40">単語を追加するとここに表示されます。</p>}</aside>
    </main>
  );
}

function BooksView({ app, onCreate, onDelete }: { app: ReturnType<typeof useStudyApp>; onCreate: () => void; onDelete: (book: WordBook) => void }) {
  const eikenBooks = app.books.filter(book => book.kind === "eiken");
  const customBooks = app.books.filter(book => book.kind === "custom");
  const renderBooks = (books: WordBook[]) => <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{books.map(book => <BookCard key={book.id} book={book} active={book.id === app.activeBookId} onSelect={() => { app.chooseBook(book.id); }} onDelete={() => onDelete(book)} />)}</div>;
  return <section><div className="mb-7 flex items-end justify-between gap-4"><div><p className="text-xs font-bold tracking-[0.2em] text-[#C6FF3D]">YOUR DECKS</p><h1 className="mt-1 text-3xl font-black">単語帳セット</h1><p className="mt-2 text-sm text-white/45">目的ごとに分けて、学習する単語帳を選べます。</p></div><Button onClick={onCreate} className="shrink-0 rounded-xl font-bold"><Plus className="mr-1.5 h-4 w-4" />新しく作る</Button></div><div className="mb-8"><div className="mb-3 flex items-center gap-3"><h2 className="font-bold">英検レベル別</h2><span className="rounded-full bg-[#C6FF3D]/10 px-2 py-0.5 text-xs text-[#C6FF3D]">{eikenBooks.reduce((sum, book) => sum + book.words.length, 0).toLocaleString()}語</span></div><p className="mb-4 text-xs text-white/40">5級〜1級・準2級プラス。受験対策用のスターター語彙セットです。</p>{renderBooks(eikenBooks)}</div><div><div className="mb-3 flex items-center justify-between"><h2 className="font-bold">マイ単語帳</h2><span className="text-xs text-white/35">{customBooks.length}セット</span></div>{renderBooks(customBooks)}</div></section>;
}

function StatsView({ app, onEdit }: { app: ReturnType<typeof useStudyApp>; onEdit: () => void }) {
  const mastered = app.books.reduce((sum, book) => sum + book.words.filter(word => word.status === "mastered").length, 0);
  const forgotten = app.books.reduce((sum, book) => sum + book.words.filter(word => word.status === "forgotten").length, 0);
  return <section className="max-w-3xl"><div className="mb-6 flex items-end justify-between"><div><p className="text-xs font-bold tracking-[0.2em] text-[#C6FF3D]">YOUR PROGRESS</p><h1 className="mt-1 text-3xl font-black">学習記録</h1></div><Button variant="ghost" onClick={onEdit} className="text-white/60"><Settings2 className="mr-1.5 h-4 w-4" />プロフィール</Button></div><div className="mb-4 rounded-2xl border border-[#C6FF3D]/20 bg-[#C6FF3D]/[0.06] p-5"><p className="text-sm text-white/55">{app.profile?.name}さんの目標</p><p className="mt-2 text-xl font-bold">「{app.profile?.goal}」</p></div><div className="grid gap-3 sm:grid-cols-3"><StatCard icon={<Clock3 />} label="学習時間" value={formatStudyTime(app.stats.totalStudySeconds)} /><StatCard icon={<Check />} label="覚えた単語" value={`${mastered}語`} /><StatCard icon={<Flame />} label="学習回数" value={`${app.stats.totalReviewed}回`} /></div><div className="mt-6 rounded-2xl border border-white/10 bg-[#111113] p-5"><div className="flex items-center justify-between"><h2 className="font-bold">覚えていない単語</h2><span className="text-2xl font-black text-[#D5B3FF]">{forgotten}語</span></div><p className="mt-2 text-sm text-white/45">学習中に「覚えていない」と判定した単語です。学習画面の「覚えていない」モードで復習できます。</p></div></section>;
}

function ProfileSetup({ onSave }: { onSave: (profile: { name: string; goal: string }) => void }) { const [name, setName] = useState(""); const [goal, setGoal] = useState(""); return <div className="stage-bg grain flex min-h-screen items-center justify-center px-4"><div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#111113] p-6 shadow-2xl sm:p-8"><div className="mb-8"><div className="mb-5 flex items-center gap-2"><span className="text-2xl font-black">eitango</span><span className="h-1.5 w-1.5 rounded-full bg-[#C6FF3D]" /></div><p className="text-xs font-bold tracking-[0.2em] text-[#C6FF3D]">YOUR STUDY SPACE</p><h1 className="mt-2 text-3xl font-black">学習の準備をしましょう</h1><p className="mt-3 text-sm leading-relaxed text-white/50">名前と目標を設定すると、学習記録をあなた専用に保存できます。入力内容はこの端末だけに保存されます。</p></div><label className="mb-4 block"><span className="mb-2 block text-sm font-bold">呼び名</span><Input autoFocus value={name} onChange={e => setName(e.target.value)} placeholder="例）たろう" className="h-12 border-white/10 bg-black/40" /></label><label className="block"><span className="mb-2 block text-sm font-bold">学習の目標</span><Textarea value={goal} onChange={e => setGoal(e.target.value)} placeholder="例）英検2級に合格する" rows={3} className="resize-none border-white/10 bg-black/40" /></label><Button disabled={!name.trim() || !goal.trim()} onClick={() => onSave({ name: name.trim(), goal: goal.trim() })} className="mt-6 h-12 w-full rounded-xl font-bold">学習を始める<Sparkles className="ml-2 h-4 w-4" /></Button></div></div>; }

function BookPicker({ books, activeId, onChange }: { books: WordBook[]; activeId: string; onChange: (id: string) => void }) { return <select value={activeId} onChange={e => onChange(e.target.value)} className="h-11 max-w-[58%] rounded-xl border border-white/10 bg-[#111113] px-3 text-sm font-bold outline-none focus:border-[#C6FF3D]/60">{books.map(book => <option key={book.id} value={book.id}>{book.name}</option>)}</select>; }
function NavButton({ active, onClick, icon, label, badge }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string; badge?: number }) { return <button type="button" onClick={onClick} className={cn("flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-bold transition-colors", active ? "bg-white text-black" : "text-white/45 hover:text-white")} >{icon && <span className="h-4 w-4">{icon}</span>}{label}{badge !== undefined && <span className={cn("text-xs", active ? "text-black/50" : "text-white/30")}>{badge}</span>}</button>; }
function ModeButton({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) { return <button type="button" onClick={onClick} className={cn("rounded-lg px-3 py-2 text-xs font-bold", active ? "bg-white text-black" : "text-white/45 hover:text-white")}>{label}</button>; }
function WordRow({ word, active, onSelect, onEdit, onDelete }: { word: StudyWord; active: boolean; onSelect: () => void; onEdit: () => void; onDelete: () => void }) { return <div className={cn("group flex items-center gap-1 rounded-xl border px-2.5 py-2", active ? "border-[#C6FF3D]/40 bg-[#C6FF3D]/[0.06]" : "border-transparent bg-white/[0.03]")}><button type="button" onClick={onSelect} className="min-w-0 flex-1 text-left"><span className="block truncate text-sm font-bold">{word.word}</span><span className="block truncate text-xs text-white/40">{word.meaning}</span></button><span title={word.status === "forgotten" ? "覚えていない" : word.status === "mastered" ? "習得済み" : "未学習"} className={cn("h-2 w-2 shrink-0 rounded-full", word.status === "forgotten" ? "bg-[#D5B3FF]" : word.status === "mastered" ? "bg-[#C6FF3D]" : "bg-white/20")} /><button type="button" onClick={onEdit} aria-label="編集" title="編集" className="rounded p-1 text-white/30 hover:bg-white/10 hover:text-white"><Edit3 className="h-3.5 w-3.5" /></button><button type="button" onClick={onDelete} aria-label="削除" title="削除" className="rounded p-1 text-white/30 hover:bg-[#ff5c5c]/15 hover:text-[#ff9b9b]"><Trash2 className="h-3.5 w-3.5" /></button></div>; }
function BookCard({ book, active, onSelect, onDelete }: { book: WordBook; active: boolean; onSelect: () => void; onDelete: () => void }) { const forgotten = book.words.filter(word => word.status === "forgotten").length; return <div className={cn("rounded-2xl border bg-[#111113] p-5 transition-colors", active ? "border-[#C6FF3D]/50" : "border-white/10 hover:border-white/20")}><button type="button" onClick={onSelect} className="w-full text-left"><div className="mb-5 flex items-center justify-between"><span className="h-3 w-3 rounded-full" style={{ backgroundColor: book.color }} /><span className="text-xs text-white/35">{book.kind === "eiken" ? "英検セット" : "自分で作成"}</span></div><h2 className="text-xl font-black">{book.name}</h2><p className="mt-1 text-sm text-white/45">{book.words.length}語 {forgotten > 0 && `・復習 ${forgotten}語`}</p></button>{book.kind === "custom" && <button type="button" onClick={onDelete} className="mt-5 text-xs text-white/30 hover:text-[#ff7a7a]"><Trash2 className="mr-1 inline h-3.5 w-3.5" />削除</button>}</div>; }
function EmptyStudy({ mode, book }: { mode: "all" | "forgotten"; book: WordBook | null }) { return <div className="flex aspect-[16/10] flex-col items-center justify-center rounded-3xl border border-dashed border-white/15 bg-white/[0.02] p-8 text-center"><div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-[#C6FF3D]/10 text-[#C6FF3D]"><Check className="h-7 w-7" /></div><p className="text-lg font-bold">{mode === "forgotten" ? "覚えていない単語はありません" : `${book?.name ?? "単語帳"}は空です`}</p><p className="mt-2 max-w-sm text-sm text-white/45">{mode === "forgotten" ? "学習中に「覚えていない」と判定した単語がここに集まります。" : "下のフォームから最初の単語を追加しましょう。"}</p></div>; }
function BookCreator({ onClose, onCreate }: { onClose: () => void; onCreate: (name: string) => void }) { const [name, setName] = useState(""); return <Overlay title="新しい単語帳" onClose={onClose}><p className="mb-4 text-sm text-white/50">目的やテーマごとに単語帳を作れます。</p><Input autoFocus value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === "Enter" && name.trim() && onCreate(name)} placeholder="例）TOEIC Part 5" className="h-12 border-white/10 bg-black/40" /><Button disabled={!name.trim()} onClick={() => onCreate(name)} className="mt-4 h-11 w-full rounded-xl font-bold">作成する</Button></Overlay>; }
const TUTORIAL_STEPS = [
  { eyebrow: "STEP 1", title: "カードをタップして意味を見る", description: "中央のカードをタップすると、英単語と日本語の意味を切り替えられます。まずは思い出せるか考えてから答えを確認しましょう。", icon: <BookOpen className="h-6 w-6" /> },
  { eyebrow: "STEP 2", title: "覚えたかどうかを判定", description: "「覚えた」か「覚えていない」を押すと、判定を記録して自動で次のカードへ進みます。手動で次へ押す必要はありません。", icon: <Check className="h-6 w-6" /> },
  { eyebrow: "STEP 3", title: "不安な単語だけ復習", description: "上部の「覚えていない」モードを選ぶと、不安な単語だけを繰り返し学習できます。覚えたら通常モードへ戻せます。", icon: <CircleHelp className="h-6 w-6" /> },
  { eyebrow: "STEP 4", title: "単語帳と記録を活用", description: "「単語帳」では目的別セットを選び、単語を追加・編集できます。「記録」では学習時間や判定数を確認できます。", icon: <BarChart3 className="h-6 w-6" /> },
];

function Tutorial({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState(0);
  const current = TUTORIAL_STEPS[step];
  const last = step === TUTORIAL_STEPS.length - 1;
  return <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 px-4 py-6 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="tutorial-title">
    <div className="w-full max-w-lg rounded-3xl border border-[#C6FF3D]/20 bg-[#161618] p-6 shadow-2xl sm:p-8">
      <div className="mb-7 flex items-start justify-between gap-4"><div><p className="text-xs font-bold tracking-[0.2em] text-[#C6FF3D]">はじめての方へ</p><h2 id="tutorial-title" className="mt-2 text-2xl font-black">eitangoの使い方</h2></div><button type="button" onClick={onClose} className="rounded-lg p-1 text-white/40 hover:bg-white/10 hover:text-white" aria-label="チュートリアルを閉じる"><X className="h-5 w-5" /></button></div>
      <div className="mb-6 flex gap-1.5" aria-label={`${step + 1} / ${TUTORIAL_STEPS.length}`}>{TUTORIAL_STEPS.map((_, index) => <span key={index} className={cn("h-1.5 flex-1 rounded-full", index <= step ? "bg-[#C6FF3D]" : "bg-white/10")} />)}</div>
      <div className="mb-4 rounded-2xl border border-[#C6FF3D]/20 bg-black/30 p-4"><TutorialDemo step={step} /></div>
      <div className="mb-7 rounded-2xl border border-white/10 bg-white/[0.03] p-5"><div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-[#C6FF3D]/10 text-[#C6FF3D]">{current.icon}</div><p className="text-xs font-bold tracking-[0.16em] text-white/35">{current.eyebrow}</p><h3 className="mt-2 text-xl font-black">{current.title}</h3><p className="mt-3 text-sm leading-7 text-white/55">{current.description}</p></div>
      <div className="flex items-center justify-between gap-3"><button type="button" onClick={onClose} className="text-sm font-bold text-white/40 hover:text-white">あとで見る</button><div className="flex gap-2">{step > 0 && <Button variant="secondary" onClick={() => setStep(value => value - 1)} className="rounded-xl">戻る</Button>}<Button onClick={() => last ? onClose() : setStep(value => value + 1)} className="rounded-xl font-bold">{last ? "学習を始める" : "次へ"}</Button></div></div>
    </div>
  </div>;
}

function TutorialDemo({ step }: { step: number }) {
  const pointer = (number: string, label: string) => <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C6FF3D]/50 bg-[#17191A] px-2 py-1 text-[10px] font-bold text-white shadow-lg"><span className="grid h-4 w-4 place-items-center rounded-full bg-[#C6FF3D] text-[9px] font-black text-black">{number}</span><MousePointer2 className="h-3 w-3 text-[#C6FF3D]" />{label}</span>;
  if (step === 0) return <div className="text-center"><p className="mb-2 text-[10px] font-bold tracking-wider text-white/35">カードをめくる</p><div className="relative mx-auto max-w-xs rounded-xl bg-white p-5 text-left text-black shadow-lg"><p className="text-[9px] tracking-[0.2em] text-black/40">ENGLISH</p><p className="mt-5 text-2xl font-black">serendipity</p><p className="mt-5 text-[10px] text-black/45">タップして意味を見る</p><span className="absolute -right-2 -top-3 rotate-3">{pointer("01", "カードをめくる")}</span></div></div>;
  if (step === 1) return <div><p className="mb-2 text-center text-[10px] font-bold tracking-wider text-white/35">答えたあとに記録</p><div className="relative mx-auto grid max-w-xs grid-cols-2 gap-2"><div className="rounded-xl border border-[#D5B3FF]/30 bg-[#D5B3FF]/10 px-2 py-3 text-center text-xs font-bold text-[#DCC2FF]">覚えていない</div><div className="rounded-xl bg-[#C6FF3D] px-2 py-3 text-center text-xs font-bold text-black">覚えた</div><span className="absolute -right-2 -top-4">{pointer("02", "判定を記録")}</span></div></div>;
  if (step === 2) return <div><p className="mb-2 text-center text-[10px] font-bold tracking-wider text-white/35">復習する単語を絞り込む</p><div className="relative mx-auto flex max-w-xs rounded-xl border border-white/10 bg-[#111113] p-1"><span className="flex-1 rounded-lg bg-white px-2 py-2 text-center text-xs font-bold text-black">すべて</span><span className="flex-1 rounded-lg px-2 py-2 text-center text-xs font-bold text-white/60">覚えていない</span><span className="absolute -right-2 -top-4">{pointer("03", "復習モード")}</span></div></div>;
  return <div><p className="mb-2 text-center text-[10px] font-bold tracking-wider text-white/35">見たい画面へ移動</p><div className="relative mx-auto flex max-w-xs gap-1 rounded-xl border border-white/10 bg-[#111113] p-1"><span className="flex-1 rounded-lg bg-white px-2 py-2 text-center text-xs font-bold text-black">学習</span><span className="flex-1 rounded-lg px-2 py-2 text-center text-xs font-bold text-white/60">単語帳</span><span className="flex-1 rounded-lg px-2 py-2 text-center text-xs font-bold text-white/60">記録</span><span className="absolute -right-2 -top-4">{pointer("04", "画面を切り替える")}</span></div></div>;
}

function ProfileEditor({ profile, onClose, onSave }: { profile: { name: string; goal: string }; onClose: () => void; onSave: (profile: { name: string; goal: string }) => void }) { const [name, setName] = useState(profile.name); const [goal, setGoal] = useState(profile.goal); return <Overlay title="プロフィール" onClose={onClose}><Input value={name} onChange={e => setName(e.target.value)} placeholder="呼び名" className="mb-3 h-11 border-white/10 bg-black/40" /><Textarea value={goal} onChange={e => setGoal(e.target.value)} rows={3} placeholder="学習の目標" className="resize-none border-white/10 bg-black/40" /><Button onClick={() => onSave({ name, goal })} className="mt-4 h-11 w-full rounded-xl font-bold">保存する</Button></Overlay>; }
function WordEditor({ word, onClose, onSave }: { word: StudyWord; onClose: () => void; onSave: (word: string, meaning: string) => void }) { const [value, setValue] = useState(word.word); const [meaning, setMeaning] = useState(word.meaning); return <Overlay title="単語を編集" onClose={onClose}><Input value={value} onChange={e => setValue(e.target.value)} className="mb-3 h-11 border-white/10 bg-black/40" /><Textarea value={meaning} onChange={e => setMeaning(e.target.value)} rows={3} className="resize-none border-white/10 bg-black/40" /><Button onClick={() => onSave(value, meaning)} className="mt-4 h-11 w-full rounded-xl font-bold">更新する</Button></Overlay>; }
function ConfirmDelete({ book, onClose, onConfirm }: { book: WordBook; onClose: () => void; onConfirm: () => void }) { return <Overlay title="単語帳を削除しますか？" onClose={onClose}><p className="text-sm text-white/55">「{book.name}」と中の単語が削除されます。この操作は元に戻せません。</p><div className="mt-5 flex gap-2"><Button variant="secondary" onClick={onClose} className="h-11 flex-1 rounded-xl">キャンセル</Button><Button onClick={onConfirm} className="h-11 flex-1 rounded-xl bg-[#ff5c5c] font-bold hover:bg-[#ff4747]">削除する</Button></div></Overlay>; }
function ConfirmDeleteWord({ word, onClose, onConfirm }: { word: StudyWord; onClose: () => void; onConfirm: () => void }) { return <Overlay title="単語を削除しますか？" onClose={onClose}><p className="text-sm text-white/55">「{word.word}」を単語帳から削除します。この操作は元に戻せません。</p><div className="mt-5 flex gap-2"><Button variant="secondary" onClick={onClose} className="h-11 flex-1 rounded-xl">キャンセル</Button><Button onClick={onConfirm} className="h-11 flex-1 rounded-xl bg-[#ff5c5c] font-bold hover:bg-[#ff4747]">削除する</Button></div></Overlay>; }
function Overlay({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) { return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm"><div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#161618] p-5 shadow-2xl"><div className="mb-5 flex items-center justify-between"><h2 className="text-lg font-bold">{title}</h2><button type="button" onClick={onClose} className="rounded-lg p-1 text-white/40 hover:bg-white/10 hover:text-white"><X className="h-5 w-5" /></button></div>{children}</div></div>; }
function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) { return <div className="rounded-2xl border border-white/10 bg-[#111113] p-4"><span className="mb-4 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.06] text-[#C6FF3D]">{icon}</span><p className="text-xs text-white/45">{label}</p><p className="mt-1 text-2xl font-black">{value}</p></div>; }
function speak(text: string) { if (typeof window === "undefined" || !("speechSynthesis" in window)) return; const utterance = new SpeechSynthesisUtterance(text); utterance.lang = "en-US"; utterance.rate = 0.9; window.speechSynthesis.cancel(); window.speechSynthesis.speak(utterance); }
