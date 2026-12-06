import type { OwnPostWithMetrics, PostDraft, WinningPattern } from "@/types/own-post";
import { LINE_BREAK_RULE } from "@/lib/openai/lineBreakRule";
import { aggregateByHook, aggregateByTheme, relativeScores } from "./content";

/**
 * Drafts written in the ChatGPT app instead of through the OpenAI API (so they cost nothing
 * extra): the app builds the request to paste into ChatGPT, and reads ChatGPT's answer back.
 */

const RECENT_POSTS = 100;
const EXAMPLE_POSTS = 8;
const EXISTING_DRAFTS = 10;

const pct = (share: number | null) => (share === null ? "-" : `${Math.round(share * 100)}%`);
const times = (value: number | null) => (value === null ? "-" : `${value.toFixed(2)}倍`);
const oneLine = (text: string) => text.replace(/\s*\r?\n\s*/g, " / ");

/** The account's own numbers, built on the server (it needs every post). */
export function buildPostStats({ posts, insights }: { posts: OwnPostWithMetrics[]; insights: WinningPattern[] }): string {
  const themes = aggregateByTheme(posts).filter((s) => s.postCount >= 5);
  const hooks = aggregateByHook(posts).filter((s) => s.postCount >= 5);

  const relative = relativeScores(posts);
  const recent = [...posts]
    .filter((p) => p.postedAt && relative.has(p.id))
    .sort((a, b) => new Date(b.postedAt!).getTime() - new Date(a.postedAt!).getTime())
    .slice(0, RECENT_POSTS);
  const examples = [...recent].sort((a, b) => relative.get(b.id)! - relative.get(a.id)!).slice(0, EXAMPLE_POSTS);

  const lines: string[] = [
    "## 私の過去の投稿の成績",
    "「自分比」は、いいね数 ÷ その直前30投稿のいいね数の中央値です。フォロワーの増加の影響を除いた指標で、3倍以上をバズと数えています。",
    "",
    "### テーマ別（自分比の中央値・バズ率・件数）",
    ...themes.map((s) => `- ${s.label}: ${times(s.relativeMedian)}・${pct(s.buzzShare)}・${s.postCount}件`),
    "",
    "### 1行目の型別（自分比の中央値・バズ率・件数）",
    ...hooks.map((s) => `- ${s.label}: ${times(s.relativeMedian)}・${pct(s.buzzShare)}・${s.postCount}件`),
    "",
    `### 最近${recent.length}件のうち、自分比が高かった投稿`,
    ...examples.map((p) => `- （自分比${times(relative.get(p.id)!)}・いいね${p.likeCount}）${oneLine(p.text)}`),
  ];
  if (insights.length > 0) {
    lines.push("", "### 分析で見つかった勝ちパターン", ...insights.map((i) => `- ${i.title}: ${i.description}`));
  }
  return lines.join("\n");
}

/** The whole request to paste into ChatGPT. Built in the browser, so it always lists the drafts shown now. */
export function composeChatGptRequest({
  stats,
  drafts,
  topic,
  count = 5,
}: {
  stats: string;
  drafts: PostDraft[];
  topic?: string;
  count?: number;
}): string {
  const lines: string[] = [
    "あなたは、私のX（旧Twitter）の投稿を一緒に考える編集者です。",
    `下の「私の過去の投稿の成績」をもとに、私のアカウントで伸びそうな投稿案を${count}本作ってください。`,
  ];
  if (topic?.trim()) lines.push(`今回のお題: ${topic.trim()}`);
  lines.push("", stats);
  if (drafts.length > 0) {
    lines.push(
      "",
      "### もう作ってある投稿案（これと同じ内容は避けてください）",
      ...drafts.slice(-EXISTING_DRAFTS).map((d) => `- ${oneLine(d.text)}`),
    );
  }
  lines.push(
    "",
    "## 書き方のルール",
    "- 1本は、X上の140字以内（全角1字・半角0.5字）にしてください。",
    `- ${LINE_BREAK_RULE}`,
    "- 私の体験談や数字を、想像で書かないでください。必要なところは「【ここに自分の体験】」のように空けておいてください。",
    "- 成績の数字から言えないことを、根拠にしないでください。",
    "",
    "## 答え方",
    "次の形のJSONを、1つのコードブロックだけで返してください。説明の文は要りません。",
    "```json",
    '[{"text": "投稿の本文（改行は\\n）", "rationale": "この形にした理由（どの成績を根拠にしたか）", "basedOnPattern": "使ったテーマと型"}]',
    "```",
  );
  return lines.join("\n");
}

export type ParsedDrafts = { drafts: Omit<PostDraft, "id">[] } | { error: string };

/** Reads the drafts out of ChatGPT's answer (a JSON array, with or without a ```json block). */
export function parseChatGptDrafts(answer: string): ParsedDrafts {
  const fenced = answer.match(/```(?:json)?\s*([\s\S]*?)```/);
  let body = (fenced ? fenced[1] : answer).trim();
  if (!body.startsWith("[") && !body.startsWith("{")) {
    const start = body.indexOf("[");
    const end = body.lastIndexOf("]");
    if (start === -1 || end <= start) return { error: "ChatGPTの返事の中に、投稿案のJSONが見つかりませんでした" };
    body = body.slice(start, end + 1);
  }
  // A raw line break inside a JSON string is invalid; copies from a phone sometimes have them.
  body = body.replace(/"(?:[^"\\]|\\.)*"/g, (s) => s.replace(/\r?\n/g, "\\n"));

  let data: unknown;
  try {
    data = JSON.parse(body);
  } catch {
    return { error: "JSONとして読めませんでした。ChatGPTの返事を、コードブロックごとそのまま貼ってください" };
  }
  const list = Array.isArray(data) ? data : (data as { drafts?: unknown })?.drafts;
  if (!Array.isArray(list)) return { error: "投稿案の一覧（[ ... ]）が見つかりませんでした" };

  const drafts = list
    .filter((d): d is Record<string, unknown> => typeof d === "object" && d !== null)
    .map((d) => ({
      text: typeof d.text === "string" ? d.text.replace(/\r\n/g, "\n").trim() : "",
      rationale: typeof d.rationale === "string" ? d.rationale : "",
      basedOnPattern: typeof d.basedOnPattern === "string" ? d.basedOnPattern : "",
    }))
    .filter((d) => d.text.length > 0);
  if (drafts.length === 0) return { error: "本文（text）のある投稿案がありませんでした" };
  return { drafts };
}
