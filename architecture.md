# eitango アーキテクチャ

## 概要

- スタック: React 19 + TypeScript + Vite 7 + Tailwind CSS 4（shadcn/ui コンポーネント、sonner トースト、lucide-react アイコン）。
- 配信: 静的サイト（`pnpm build:static` → `dist/public`）。サーバーとデータベースは無効。`server/` 配下のヘルパーは未使用のまま残る。
- 永続化: ブラウザの `localStorage`（キー `eitango.words.v1`）。単語配列の順序がカードの表示順そのもの。

## 構成

| パス | 役割 |
| --- | --- |
| `client/src/lib/words.ts` | `Word` 型、保存/読込（初回サンプル投入・壊れたデータの除外）、`shuffle` / `shuffleDistinct`（Fisher–Yates）、`cleanText` |
| `client/src/hooks/useWordBook.ts` | 単語帳の状態: 単語配列、表示中カード、裏表、追加/更新/削除/復元/全削除/シャッフル |
| `client/src/components/Flashcard.tsx` | CSS 3D で回転するカード。表面=英単語、裏面=意味。後ろに重ねた束 |
| `client/src/components/WordForm.tsx` | 追加・編集フォーム |
| `client/src/components/WordList.tsx` | 一覧、カードへの移動、発音・編集・削除ボタン |
| `client/src/pages/Home.tsx` | 画面レイアウト、キーボード操作（← → Space）、削除の取り消し、全削除の確認 |
| `client/src/index.css` | 黒テーマのトークン、フォント、フリップ・登場アニメーション |

## 設計メモ

- テーマは常にダーク（`ThemeProvider defaultTheme="dark"`）で、`:root` と `.dark` に同じ黒基調のパレットを置く。
- カード移動時は `key={word.id}` で登場アニメーションを再生し、裏表は表（英単語）に戻る。シャッフル時は表示中のカードを維持。
- `prefers-reduced-motion` では回転とアニメーションを無効化。
- テスト: `client/src/lib/words.test.ts`（シャッフルの並べ替え性、保存・復元、初回サンプル、破損データ処理）。

## デザイン

- **Design Movement**: モノクロのミニマル・スイス寄りのタイポグラフィ。単語そのものが主役。
- **Core Principles**: 黒地に白の強いコントラスト／文字を大きく／要素は少なく／操作は1タップ。
- **Color Philosophy**: 黒（#0A0A0B）は夜の集中を表し、カード表面だけが白で反転して光る。シグネチャーカラーはライム（#C6FF3D）で、表裏の目印・進捗・アクティブ項目だけに使う。
- **Layout Paradigm**: 左に「舞台」（大きなカード）、右に「作業台」（フォームと一覧）。モバイルはカードが先頭。
- **Signature Elements**: カードの束の縁、細い進捗バー、ライムの小さなドット。
- **Interaction Philosophy**: カードをタップ＝めくる、Enter＝追加、← →＝移動。すべて即時に反応し、削除は取り消せる。
- **Animation**: 回転は 620ms の滑らかなイージング、移動時は 380ms のフェードアップ。控えめで素早い。
- **Typography System**: Noto Sans JP（900=英単語、700=見出しと意味、400/500=補足）。英単語は文字数でサイズを自動調整。
- **Brand Essence**: 入力して、めくって覚える自分だけの単語帳 — シンプル／鋭い／軽快。
- **Brand Voice**: 短く、命令形。「タップして意味を見る」「最初の単語を追加しましょう」
- **Wordmark & Logo**: 小さな小文字の `eitango` ＋ ライムのドット。アイコンは白いカードに「A」。
- **Signature Brand Color**: ライム #C6FF3D
