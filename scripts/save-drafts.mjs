// Adds hand-written post drafts to the 「分析」 page (/analysis).
//
//   node --env-file=.env.local scripts/save-drafts.mjs <drafts.json>          # dry run
//   node --env-file=.env.local scripts/save-drafts.mjs <drafts.json> --apply  # write
//
// <drafts.json> is an array of { text, rationale, basedOnPattern }. Line breaks in text are "\n".
// The page shows the newest own_post_drafts row of the newest analysis, so this inserts a new
// row that holds every draft already shown plus the new ones (numbered after them). Older rows
// are kept, so nothing is lost.
import { neon } from "@neondatabase/serverless";
import { readFileSync } from "node:fs";

const file = process.argv[2];
const apply = process.argv.includes("--apply");
if (!file) {
  console.error("usage: save-drafts.mjs <drafts.json> [--apply]");
  process.exit(1);
}

const input = JSON.parse(readFileSync(file, "utf-8"));
const bad = input.filter((d) => typeof d.text !== "string" || !d.text.trim());
if (!Array.isArray(input) || input.length === 0 || bad.length > 0) {
  console.error("drafts.json must be a non-empty array of { text, rationale, basedOnPattern }");
  process.exit(1);
}

const sql = neon(process.env.DATABASE_URL);
const [analysis] = await sql`select id from own_post_analyses order by created_at desc limit 1`;
if (!analysis) {
  console.error("no analysis yet: run 「勝ちパターン分析」 on /analysis once first");
  process.exit(1);
}
const [prev] = await sql`
  select result from own_post_drafts where analysis_id = ${analysis.id}
  order by created_at desc limit 1`;
const kept = prev?.result?.drafts ?? [];
const added = input.map((d, i) => ({
  id: String(kept.length + 1 + i),
  text: d.text.replace(/\r?\n/g, "\r\n"),
  rationale: d.rationale ?? "",
  basedOnPattern: d.basedOnPattern ?? "",
}));
const result = { ...(prev?.result ?? {}), drafts: [...kept, ...added] };

console.log(`analysis ${analysis.id}: ${kept.length} drafts shown now, adding ${added.length}`);
for (const d of added) console.log(`--- #${d.id}\n${d.text.replace(/\r\n/g, "\n")}`);
if (!apply) {
  console.log("\ndry run. add --apply to save.");
  process.exit(0);
}
const [row] = await sql`
  insert into own_post_drafts (analysis_id, result)
  values (${analysis.id}, ${JSON.stringify(result)}::jsonb) returning id`;
console.log(`saved as own_post_drafts ${row.id} (${result.drafts.length} drafts)`);
