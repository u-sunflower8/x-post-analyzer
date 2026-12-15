<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Working on this app (for Codex or any other agent)

Read `README.md` first: setup, environment variables, and why things are the way they are.

## Rules

- **Never call a paid API to test.** OpenAI (`/api/*` routes that generate or analyze) and X API (search, 「Xから自動取得」) cost money per call. Ask the owner first, and keep any test to one small call.
- Database scripts dry-run by default. Show the dry-run output, then add `--apply` only when it looks right.
- Never delete anything on X itself. `delete-own-posts.mjs` only removes rows from this app.
- Commit and push to `master` deploys to production (Vercel).
- Only registered passkeys get in (`src/proxy.ts`). To check pages locally: while enrollment is open, register a Chrome virtual authenticator (CDP `WebAuthn.addVirtualAuthenticator`); while it is closed, insert a dummy `passkeys` row (public_key 'none') and sign a session cookie with the local `SESSION_SECRET` (HMAC-SHA256, format in `src/lib/auth/token.ts`). Local and production share one database: delete the test row afterwards and leave `enrollment_open` as you found it.
- 「Xで開く」 opens X's post screen with the text filled in (`OpenInXButton`). X has no API for drafts.
- Look: X's light theme (white, black ink, #666, 15% hairlines, #141414 pill buttons, black-bar tabs, X blue only for links/focus), with the rounded font M PLUS Rounded 1c. Tokens are in `src/app/globals.css`; the mark is `BrandMark` (also `src/app/icon.svg` and `src/app/apple-icon.tsx`).
- Japanese text in the UI breaks at phrase boundaries (`word-break: auto-phrase`). Drafts keep each line within about 20 full-width characters (`src/lib/openai/lineBreakRule.ts`).

## Routine jobs (run on the PC, with `.env.local` present)

| Job | Command |
|---|---|
| Import a new X data archive | `node --env-file=.env.local scripts/import-x-archive.mjs <archive>/data` (then `--apply`) |
| List posts that have no theme/hook yet | `node --env-file=.env.local scripts/export-unlabeled.mjs <out.json>` |
| Write theme/hook labels | `node --env-file=.env.local scripts/import-theme-labels.mjs <labels.json>` (then `--apply`) |
| Add hand-written drafts to /analysis | `node --env-file=.env.local scripts/save-drafts.mjs <drafts.json>` (then `--apply`) |
| Remove posts from the app | `node --env-file=.env.local scripts/delete-own-posts.mjs <backup.json> <id> ...` (then `--apply`) |

## Labeling rules (theme and hook)

Read every unlabeled post and give it one theme and one hook. Codes are in `src/lib/own-posts/themes.ts`.

Theme (what the post is about):
- `inv` 投資 — stocks, funds, NISA, markets, 株クラ talk
- `fire` FIRE — early retirement, side-FIRE, living off assets
- `society` 社会・税金・働き方 — taxes, social insurance, policy, work and companies
- `love` 恋愛・結婚×お金 — dating, marriage, partners, mixed with money
- `life` 人生論・自己啓発 — life lessons, mindset
- `save` 節約・お金の使い方 — saving, spending, prices, points
- `daily` 日常・雑談 — greetings, food, weather, chatter
- `community` 節目報告・自己紹介 — follower milestones, self-introductions, thanks

Hook (the type of the first line):
- `ask` 問いかけ — the first line ends with 「？」 or asks the reader to choose/answer
- `aruaru` あるある — a relatable "isn't this so" observation
- `data` 数字・データ — opens with a figure or statistic
- `claim` 断定・問題提起 — a flat statement or provocation
- `list` 箇条書き — the body is a list
- `story` 体験談 — the author's own experience
- `greet` 挨拶・報告 — おはよう, thanks, milestone reports

When a post fits two, pick by the first line: a question is `ask`, a flat statement is `claim`.
