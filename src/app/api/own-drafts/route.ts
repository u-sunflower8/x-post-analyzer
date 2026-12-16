import { NextResponse } from "next/server";
import { getLatestDraftByAnalysisId, getOwnPostAnalysisById, insertOwnPostDraft } from "@/lib/db/queries";
import { ownPostDraftRowToDrafts } from "@/lib/db/mappers";
import { parseChatGptDrafts } from "@/lib/own-posts/chatgptDrafts";
import { fixLineBreaks } from "@/lib/openai/lineBreakRule";
import type { PostDraft } from "@/types/own-post";

/**
 * Saves drafts pasted from ChatGPT (no OpenAI API call). The analysis page shows the newest
 * drafts row, so a new row is written with every draft already shown plus the new ones.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { analysisId?: string; answer?: string };
  if (!body.analysisId || !body.answer?.trim()) {
    return NextResponse.json({ error: "ChatGPTの返事を貼り付けてください" }, { status: 400 });
  }

  const analysis = await getOwnPostAnalysisById(body.analysisId);
  if (!analysis) {
    return NextResponse.json({ error: "勝ちパターン分析が見つかりません" }, { status: 404 });
  }

  const parsed = parseChatGptDrafts(body.answer);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const previous = await getLatestDraftByAnalysisId(analysis.id);
  const kept: PostDraft[] = previous ? ownPostDraftRowToDrafts(previous).result.drafts : [];
  const added: PostDraft[] = fixLineBreaks(parsed.drafts).map((d, i) => ({ id: String(kept.length + 1 + i), ...d }));

  const inserted = await insertOwnPostDraft(analysis.id, { ...(previous?.result ?? {}), drafts: [...kept, ...added] });
  return NextResponse.json({ drafts: ownPostDraftRowToDrafts(inserted).result.drafts, added: added.length });
}

/**
 * Marks a saved draft as posted on X, or back to not posted. Like POST, it writes a new
 * drafts row (the page always reads the newest one), so earlier rows stay as history.
 */
export async function PATCH(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    analysisId?: string;
    draftId?: string;
    posted?: boolean;
  };
  if (!body.analysisId || !body.draftId || typeof body.posted !== "boolean") {
    return NextResponse.json({ error: "投稿案の指定が正しくありません" }, { status: 400 });
  }

  const previous = await getLatestDraftByAnalysisId(body.analysisId);
  if (!previous) {
    return NextResponse.json({ error: "投稿案が見つかりません" }, { status: 404 });
  }
  const drafts = ownPostDraftRowToDrafts(previous).result.drafts;
  if (!drafts.some((d) => d.id === body.draftId)) {
    return NextResponse.json({ error: "投稿案が見つかりません" }, { status: 404 });
  }

  const postedAt = body.posted ? new Date().toISOString() : null;
  const updated = drafts.map((d) => (d.id === body.draftId ? { ...d, postedAt } : d));
  const inserted = await insertOwnPostDraft(body.analysisId, { ...(previous.result ?? {}), drafts: updated });
  return NextResponse.json({ drafts: ownPostDraftRowToDrafts(inserted).result.drafts });
}
