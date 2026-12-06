// Writes the posts that have no theme/hook yet to a JSON file, for labeling by hand
// (the labeling rules are in AGENTS.md). Read-only: it does not change the database.
//
//   node --env-file=.env.local scripts/export-unlabeled.mjs <out.json>
//
// Output: an array of { id, at: "YYYY-MM-DD HH:MM" (JST), likes, reposts, text }, oldest first.
// After labeling, write { id, at, theme, hook } for each post and pass that file to
// scripts/import-theme-labels.mjs.
import { neon } from "@neondatabase/serverless";
import { writeFileSync } from "node:fs";

const out = process.argv[2];
if (!out) {
  console.error("usage: export-unlabeled.mjs <out.json>");
  process.exit(1);
}

const jst = (date) =>
  new Date(new Date(date).getTime() + 9 * 3600 * 1000).toISOString().slice(0, 16).replace("T", " ");

const sql = neon(process.env.DATABASE_URL);
const rows = await sql`
  select id, posted_at, like_count, repost_count, text
  from own_posts
  where theme is null or hook is null
  order by posted_at`;
const posts = rows.map((r) => ({
  id: r.id,
  at: r.posted_at ? jst(r.posted_at) : null,
  likes: r.like_count,
  reposts: r.repost_count,
  text: r.text,
}));
writeFileSync(out, JSON.stringify(posts, null, 2));
console.log(`unlabeled posts: ${posts.length} -> ${out}`);
