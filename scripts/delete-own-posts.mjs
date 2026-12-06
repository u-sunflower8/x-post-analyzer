// Deletes posts from the app (own_posts). It never touches X itself.
//
//   node --env-file=.env.local scripts/delete-own-posts.mjs <backup.json> <id> [<id> ...]          # dry run
//   node --env-file=.env.local scripts/delete-own-posts.mjs <backup.json> <id> [<id> ...] --apply  # delete
//
// The full rows are written to <backup.json> before deleting, so they can be put back.
// Ids are the tweet ids (the number at the end of the post's URL on X).
import { neon } from "@neondatabase/serverless";
import { writeFileSync } from "node:fs";

const args = process.argv.slice(2).filter((a) => a !== "--apply");
const apply = process.argv.includes("--apply");
const [backup, ...ids] = args;
if (!backup || !backup.endsWith(".json") || ids.length === 0) {
  console.error("usage: delete-own-posts.mjs <backup.json> <id> [<id> ...] [--apply]");
  process.exit(1);
}

const sql = neon(process.env.DATABASE_URL);
const rows = await sql`select * from own_posts where id = any(${ids})`;
const missing = ids.filter((id) => !rows.some((r) => r.id === id));
for (const r of rows) {
  console.log(`${r.id}  ${r.posted_at?.toISOString?.() ?? r.posted_at}  likes ${r.like_count}  ${String(r.text).slice(0, 40).replace(/\n/g, " ")}`);
}
if (missing.length > 0) console.log("not found:", missing.join(", "));
if (!apply) {
  console.log(`\ndry run: ${rows.length} posts would be deleted. add --apply to delete.`);
  process.exit(0);
}
writeFileSync(backup, JSON.stringify(rows, null, 2));
const deleted = await sql`delete from own_posts where id = any(${rows.map((r) => r.id)}) returning id`;
const [{ n }] = await sql`select count(*)::int as n from own_posts`;
console.log(`backed up to ${backup}, deleted ${deleted.length}, posts left: ${n}`);
