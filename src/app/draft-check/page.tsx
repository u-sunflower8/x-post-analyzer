import { getLatestDraftByAnalysisId, getLatestOwnPostAnalysis, listAllOwnPosts } from "@/lib/db/queries";
import { ownPostAnalysisRowToAnalysis, ownPostDraftRowToDrafts, ownPostRowToOwnPost } from "@/lib/db/mappers";
import { withMetrics } from "@/lib/own-posts/metrics";
import { buildPostStats } from "@/lib/own-posts/chatgptDrafts";
import { DraftCheckClient } from "@/components/draft-check/DraftCheckClient";
import type { DraftsSectionData } from "@/components/drafts/DraftsSection";

export const dynamic = "force-dynamic";

/** The drafts section needs a winning-pattern analysis: its drafts are saved under it. */
async function loadDrafts(): Promise<DraftsSectionData | null> {
  const row = await getLatestOwnPostAnalysis();
  if (!row) return null;
  const analysis = ownPostAnalysisRowToAnalysis(row);
  const draftRow = await getLatestDraftByAnalysisId(analysis.id);
  const posts = (await listAllOwnPosts()).map(ownPostRowToOwnPost).map(withMetrics);
  return {
    analysisId: analysis.id,
    stats: buildPostStats({ posts, insights: analysis.result.insights }),
    initialDrafts: draftRow ? ownPostDraftRowToDrafts(draftRow).result.drafts : [],
  };
}

export default async function DraftCheckPage() {
  const drafts = await loadDrafts();

  return (
    <div className="mx-auto max-w-3xl px-4 xl:max-w-6xl py-8 sm:px-6 sm:py-10">
      <div className="mb-8">
        <h1 className="text-[1.6rem] font-extrabold tracking-tight text-foreground">投稿案チェック</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          書いた投稿案が伸びやすい形になっているかを、あなたの過去の投稿の実績と比べてチェックします。
        </p>
      </div>
      <DraftCheckClient drafts={drafts} />
    </div>
  );
}
