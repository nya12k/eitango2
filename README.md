# eitango — 英単語カード

英単語とその意味を入力すると、カード形式でめくって覚えられる単語帳サイトです。黒を基調としたゴシック体のUIで、カードはシャッフルして順番をランダムにできます。入力した単語はブラウザ（localStorage）に保存され、次に開いたときも復元されます。

## 主な機能

| 機能 | 内容 |
| --- | --- |
| 単語の追加 | 英単語と意味を入力して追加。Enterで追加、意味欄は Shift + Enter で改行 |
| カード表示 | タップ（または Space）で英単語と意味を表裏に切り替え。判定後は自動で次のカードへ |
| シャッフル | カードの順番をランダムに並べ替え |
| 単語リスト | 一覧からカードへ移動、編集、削除（削除前に確認） |
| 発音 | ブラウザの音声合成で英単語を読み上げ |
| 自動保存 | プロフィール・単語帳・学習状態をブラウザに保存 |

## 開発

```bash
pnpm install
pnpm dev:static   # 開発サーバー（http://localhost:3000）
pnpm test         # テスト
pnpm check        # 型チェック
pnpm build:static # 静的ビルド → dist/public
```

スタックは React 19 / TypeScript / Vite / Tailwind CSS 4 の静的サイトです（サーバー・データベース不要）。

## 学習機能

複数の単語帳セット、英検レベル別のスターターセット、「覚えていない」単語だけを復習する暗記モード、名前と目標を設定するプロフィール、学習時間とレビュー数の記録に対応しています。判定は「覚えていない」「覚えた」の2択で、押すと自動的に次のカードへ進みます。GitHub Pages版のため、これらのデータはログインアカウントではなく、利用中のブラウザ内に保存されます。端末を変えた場合は同期されません。

### 英検セットの語彙データ

英検公式は各級を学習到達度（中学初級〜大学上級程度）で示しており、固定の公式語彙数を定めているわけではありません。そのため、サイトの収録数は受験学習のための目安です。現在、英検5級は600語、4級は1,100語、3級は1,290語、準2級は3,000語、準2級プラスは4,000語、2級は5,000語、準1級は7,500語、1級は10,000語を収録しています。公開されている英単語一覧や辞書情報は候補語の選定・確認にのみ参照し、市販教材の本文や訳文は転載せず、カード用に独自編集した簡潔な日本語訳を収録しています。参考情報は [`research/eiken-vocabulary-sources.md`](./research/eiken-vocabulary-sources.md) にまとめています。

## 構成

- `client/src/lib/words.ts` — 単語データ、保存/読込、シャッフル
- `client/src/hooks/useStudyApp.ts` — 単語帳・学習状態・記録の管理
- `client/src/components/Flashcard.tsx` — めくれるカード
- `client/src/pages/Home.tsx` — 追加・編集・削除フォーム、画面レイアウトと操作
- `client/src/pages/Home.tsx` — 画面レイアウトとキーボード操作

詳細は [architecture.md](./architecture.md) と [requirements.md](./requirements.md) を参照してください。

## GitHub Pages で公開する

このリポジトリには GitHub Pages 用のワークフロー（`.github/workflows/deploy-pages.yml`）が含まれています。`main` に push すると、型チェック・テスト・ビルドを実行し、`https://nya12k.github.io/eitango2/` に自動デプロイします。

1. **リポジトリの公開範囲を確認する**: GitHub Free プランでは、GitHub Pages は公開（Public）リポジトリでのみ使えます。非公開のまま公開したい場合は GitHub Pro 以上が必要です。公開にする場合: Settings → General → 最下部の Danger zone → Change visibility → Public。
2. **Pages を有効にする**: Settings → Pages → Build and deployment → Source で「GitHub Actions」を選択します。
3. **デプロイを実行する**: Actions タブで「Deploy to GitHub Pages」を開き、Re-run jobs を押します（または main に push します）。
4. `https://nya12k.github.io/eitango2/` にアクセスします（初回は反映まで数分かかることがあります）。

サイトはリポジトリのサブパス（`/eitango2/`）で配信されるため、ワークフローはリポジトリ名から `VITE_BASE_PATH` を自動設定しています。リポジトリ名を変更した場合もそのまま追従します。入力した単語はサーバーには送られず、各ブラウザの localStorage にのみ保存されます。
