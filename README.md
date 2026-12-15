# X Buzz Analyzer

Xの運用を「他人のバズ」と「自分の実績」の両面からAIで分析するツール。

- **バズ投稿検索**: X APIでキーワード検索し、エンゲージメントスコアでランキング。AIで各投稿の構造・心理面を分析し、その構造を抽象化してオリジナル投稿案を生成する（元投稿の文章は生成に使わない）。
- **自分の投稿分析**: 自分の過去投稿をCSV（Notion経由）・スクリーンショット・X APIから集め、ダッシュボードでKPI/傾向を可視化、AIで「勝ちパターン」を抽出、投稿ごとの改善提案、勝ちパターンに基づく次回投稿案の生成を行う。

旧プロジェクト（React+Vite / OpenAI / LocalStorage版）をこのNext.js版に統合した。旧版の要件定義は [要件定義書.md](./要件定義書.md) を参照（自分の投稿分析部分の背景・要件はここに記載されている）。

## 現状（2026-09-29時点）

- **本番URL**: https://x-post-analyzer-gamma.vercel.app （Vercelプロジェクト `x-post-analyzer`, scope `ai-project8`）
- **登録した端末（パスキー）からだけ開ける**（2026-12にBasic認証から切り替え）。初めての端末は `/login` で `ADMIN_PASSWORD` を入れて登録し、以後は顔認証・指紋・PINで入る。使う端末を登録し終えたら、`/devices` で「受付を締め切る」と、パスワードを知っていても新しい端末は登録できなくなる。仕組みは `src/proxy.ts`（全ページの入口チェック）、`src/lib/auth/`、`src/app/api/auth/`。パスキーはサイトのドメインに結びつくので、本番URLで登録したものはプレビューURLやlocalhostでは使えない。
  - **全端末を失くしたとき**: PCで `.env.local` がある状態なら、Neonの `app_settings` の `enrollment_open` を `true` に戻せば、パスワードで再登録できる（例: `update app_settings set value = 'true' where key = 'enrollment_open'`）。
- **データベースはNeon Postgres**（2026-09-16にSupabaseから移行済み。2026-09-29にSupabase関連の環境変数とフォルダ名も削除した）。
- **X API(Bearer Token)は設定済み・PPU(従量課金)で稼働中**。2026-09-17のテストでクレジットを使い切ったが、その後ユーザーが追加でチャージ済み。使う前に`developer.x.com`の「Credits」ページで残高を確認すること。
- 自分の投稿データは2026-09-27にXのデータアーカイブから取り込み済み（返信・リツイートを除く通常投稿427件。うち6件は以前のCSV取り込み分を表示回数付きで残している）。

## セットアップ

```bash
npm install
cp .env.local.example .env.local
```

`.env.local` に以下を設定する。

| 変数 | 取得元 |
|---|---|
| `DATABASE_URL` ほかNeon関連の変数群 | Vercel Marketplace経由でNeonを導入すると自動生成される（`vercel integration add neon`、または既存プロジェクトなら`vercel env pull`で取得）。DB本体はNeon Postgres。 |
| `X_BEARER_TOKEN` | [developer.x.com](https://developer.x.com) → App-only Bearer Token（従量課金プランで登録、月額固定費なし。投稿読み取り $0.005/件、ユーザー情報読み取り $0.010/件）。未設定でも「自分の投稿」機能（CSV/スクショ取込・ダッシュボード・勝ちパターン分析・改善提案・投稿生成）は利用可能。バズ検索とXからの自動取得のみこのキーが必須。**課金が発生するので、テストで使う際は必ず件数を絞るか事前に確認すること**（実在アカウントの全投稿取得のような操作は数ドル単位で一瞬で消費する）。 |
| `OPENAI_API_KEY` | [platform.openai.com](https://platform.openai.com) |
| `ADMIN_PASSWORD` | 任意の文字列。新しい端末をパスキー登録するときのパスワード（登録の受付中だけ使える）。 |
| `SESSION_SECRET` | 32文字以上のランダムな文字列。ログイン状態のcookieの署名に使う。変えると全端末がログアウトされる（パスキーは残るので、もう一度ログインすれば入れる）。 |

Neonのテーブルは `db/migrations/` 配下のSQLを順に適用して作成する。

```bash
node --env-file=.env.local scripts/run-migrations.mjs
```

```bash
npm run dev
```

### Next.js 16の注意点

このリポジトリのNext.jsは`middleware.ts`が非推奨になったバージョンを使っている。ルートは`src/proxy.ts`で、`export function proxy()`という名前でエクスポートする（`middleware`という名前だと動かない）。詳細は`node_modules/next/dist/docs/`配下のドキュメントを参照（`AGENTS.md`にも記載あり）。

## 画面構成

| パス | 内容 |
|---|---|
| `/` | バズ投稿検索・ランキング |
| `/posts/[id]` | バズ投稿の詳細・AI分析・投稿案生成 |
| `/dashboard` | 自分の投稿のKPIダッシュボード（時間帯・曜日・文字数ごとの傾向、テーマ別・1行目の型別の成績表） |
| `/own-posts` | 自分の投稿一覧（テーマ・1行目の型での絞り込み、投稿日・いいね・リポストでの並び替え、CSVアップロード・スクショ取込。「Xから自動取得」ボタンは2026-12に外した。API `/api/own-posts/fetch-x` は残っている） |
| `/own-posts/[id]` | 自分の投稿の詳細・改善提案 |
| `/login` | ログイン（パスキー）と、新しい端末の登録 |
| `/devices` | 登録済みの端末の一覧・削除、新しい端末の登録の受付／締め切り、ログアウト |
| `/analysis` | 自分の投稿の勝ちパターン分析（投稿案づくりは`/draft-check`の下に移した） |
| `/draft-check` | 投稿案チェック（メニューの一番左）：画面の下に「投稿案を作る」欄があり、ChatGPTアプリ経由（無料、`src/lib/own-posts/chatgptDrafts.ts`・`/api/own-drafts`）かOpenAI API（有料）で作った投稿案を保存・一覧し、「この案をチェック」で上の欄に入れて採点できる（`src/components/drafts/DraftsSection.tsx`）。書いた投稿案を過去の投稿の実績と比べて採点（無料・ルールベース）、似た過去投稿の表示、AIによる書き直し案3つ（OpenAI・有料・ボタンを押したときだけ）。入力中の投稿案は、Xのタイムライン表示・詳細表示（スマホ／PC）のプレビューと、X上の文字数（全角1・半角0.5・URL 11.5、上限140）・構成比率・改行位置のチェックをその場で表示する（`src/lib/x-text/xText.ts`、`src/components/x-preview/XPostPreview.tsx`） |

### デザイン

色とフォントは、ユーザーの別アプリ「FIREタイプ診断」（`../../fire-diagnosis`、https://fire-diagnosis-nine.vercel.app/）に揃えている。`src/app/globals.css`の`:root`変数がパレットの定義元（ベージュ背景`#f5e6d1`、アイボリーのカード`#fffdf9`、メイン色のオレンジブラウン`#c8813f`、文字色`#4a3728`）。フォントはM PLUS Rounded 1c。

- 色は`text-neutral-*`のような直書きをせず、`text-foreground`・`text-muted-foreground`・`bg-primary`・`border-border`などのテーマトークンを使う。
- 投稿本文を表示する表や枠は、読みやすさのため背景を白（`bg-white`）にしている（ユーザーの要望）。
- M PLUS Rounded 1cは日本語の文字が約300個のファイルに分かれている。全部をpreloadすると1ページ約4MBになるので、`preload: false`にしている（`src/app/layout.tsx`）。
- 自分の投稿一覧は、最初に50件だけ表示し、「さらに表示」ボタンで追加する。全件を一度に描画するとHTMLが約2MBになるため。

## 自分の投稿データの集め方

Xには投稿ごとのCSV書き出し機能が公式には無いため、以下のいずれかで集める。

1. **X APIから自動取得**（`X_BEARER_TOKEN`必須、**課金あり**）: `/own-posts` の「Xから自動取得」でユーザー名を指定すると、本文・いいね・リポスト・返信・投稿日時を自動取得する。表示回数（インプレッション数）は非公開指標のためAPIでは取得できない。投稿1件読み取り$0.005なので、投稿数が多いアカウントの初回一括取得には向かない（数千件あると数ドル〜数十ドルかかる）。新着の数件だけ追加する用途向け。
2. **Xの分析画面からのCSVエクスポート**（X Premium契約が必要、無料枠では出てこない）: 「Export Data」で期間ごと（最大90日分）にCSVをダウンロードして`/own-posts`からアップロード。`src/lib/own-posts/csv.ts`の`COLUMN_ALIASES`がX公式エクスポートの列名（Tweet text / Tweet permalink / time / impressions / likes / retweets / replies等）に対応済み。表示回数も含めて記録できる。
3. **Xのデータアーカイブ**（無料、全アカウント対象）: 設定→アカウント→「データのアーカイブをダウンロード」。リクエストから24〜48時間後にメールでZIPが届く。中の`tweets.js`に全投稿の本文・日時・いいね数・リツイート数・返信数が入っている（表示回数は含まれない）。取り込みは`node --env-file=.env.local scripts/import-x-archive.mjs <展開したフォルダ>/data`（お試し実行）→ 問題なければ末尾に`--apply`を付けて本番書き込み。通常投稿のみ対象（返信・RTは除外）、長文は`note-tweet.js`から全文を復元、返信数・引用数はアーカイブに無いため0のまま。**投稿数が多いアカウントの初回一括インポートはこれが一番安全（無料・Premium不要）**。「自分の投稿」画面の上部にも、この手順の案内を表示している（`ArchiveGuide.tsx`）。
4. **Notion CSVアップロード**: Notionのデータベースに手入力→CSVエクスポート→`/own-posts`からアップロード。列名は `fixtures/notion-template.csv` を参照。
5. **スクリーンショット取込**: 投稿のスクショをアップロードすると、AI（OpenAI Vision）が本文・投稿日時・表示回数・リポスト数・いいね数を読み取る（読み取り結果は保存前に画面上で確認・修正可能）。

## 自分の投稿の「ベスト」判定ルール（2026-09-27〜）

- **表示回数（インプレッション）は判定に使わない**（ユーザーの方針）。アーカイブ由来の投稿には表示回数が無く、率で判定すると表示回数付きの数件だけで結果が決まってしまうため。表示回数は画面に表示するだけ。
- **いいねとリツイートは別々に判定する**。合計すると96%がいいねになり、リツイートの傾向が埋もれるため。ベスト時間帯・ベスト曜日は「いいね基準」「リツイート基準」の2つを出す（`bestBucket(buckets, "avgLikes" | "avgReposts")`）。
- 比べる値は1投稿あたりの平均。**投稿が20件未満の時間帯や曜日はベスト判定の対象外**にしている（`MIN_BUCKET_SAMPLE_SIZE`）。数件の偶然の当たりで決まらないようにするため。
- 時間帯・曜日は**日本時間（Asia/Tokyo）**で集計する。サーバー（Vercel）はUTCで動くので、`getHours()`をそのまま使わないこと。
- 勝ちパターン分析（AI）には、いいね上位（`topPosts`）とリツイート上位（`topRepostedPosts`）を分けて渡す。

## 投稿のテーマ分類（2026-09-28〜）

`own_posts.theme`（投資・FIRE・社会ネタなど8種類）と`own_posts.hook`（1行目の型、問いかけ・あるあるなど7種類）の2列がある。コードとラベルの対応は`src/lib/own-posts/themes.ts`で定義している。

- 過去427件は、Claudeが全件読んで手作業で分類した。元データはリポジトリの外の`../analysis-2026-09/theme-labels.json`にあり、`node --env-file=.env.local scripts/import-theme-labels.mjs <json>`で投入する（まずお試し実行、問題なければ`--apply`）。
- 新しく取り込んだ投稿は、未分類（null）のまま。取り込み処理はtheme/hookを上書きしない。
- ダッシュボードの「自分比」は、いいね数 ÷ 直前30投稿のいいね中央値。フォロワー増加の影響を除くための指標で、3倍以上をバズとして数える（`src/lib/own-posts/content.ts`）。

## 主な制約

- X API `search/recent` の仕様上、バズ検索の検索期間は直近7日以内のみ。
- X APIは2026年2月以降、従量課金（$0.005/読み取り、月額契約なし）が新規開発者のデフォルト。検索1回30件取得で約$0.15。月間2M読み取りまでこの単価で、それ以降はEnterpriseが必要。
- 取得した投稿・AI分析結果・改善提案・生成案はNeonにキャッシュされ、同じ対象への再実行はデフォルトでキャッシュを返す（コスト対策）。明示的に再実行したい場合はUI上の「再分析」等を使う。
- バズ投稿からのオリジナル投稿案生成は、分析結果の `structureAbstract`（抽象化構造）のみを入力に使い、元投稿の本文はモデルに渡さない設計になっている。

## スクリプト

```bash
npm run dev     # 開発サーバー
npm run build   # 本番ビルド
npm run lint    # ESLint
```

データベースを直接触る作業用のスクリプト（アーカイブの取り込み、未分類の書き出し、テーマ分類の投入、投稿案の保存、投稿の削除）と、分類のルールは`AGENTS.md`にまとめてある。どれも、まずお試し実行し、問題なければ`--apply`を付けて書き込む。

## 改行のルール（AIが書く投稿）

スマホのXは1行に全角20字ほどしか入らず、超えると単語の途中でも折り返す。そのため、投稿文を作るAI（投稿案の生成・バズ投稿からのアイデア生成・投稿案の書き直し）には「1行は全角20字以内、改行は文節の切れ目で」という指示（`src/lib/openai/lineBreakRule.ts`）を入れている。AIが守らなかった行は、返す前に文節の切れ目で自動で改行する（`breakAtPhrases`）。

過去の投稿での裏付けは弱い（121〜200字の投稿では、どの行も20字以内の投稿の自分比中央値が2.00倍・19件、そうでない投稿が1.25倍・81件。全体ではほぼ差なし）。そのため、投稿案チェックの点数には入れていない。
