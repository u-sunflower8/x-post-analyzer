import { getLatestDraftByAnalysisId, getLatestOwnPostAnalysis, listAllOwnPosts } from "@/lib/db/queries";

export const dynamic = "force-dynamic";
import { ownPostAnalysisRowToAnalysis, ownPostDraftRowToDrafts, ownPostRowToOwnPost } from "@/lib/db/mappers";
import { withMetrics } from "@/lib/own-posts/metrics";
import { buildPostStats } from "@/lib/own-posts/chatgptDrafts";
import { WinningPatternsClient } from "@/components/analysis/WinningPatternsClient";

export default async function AnalysisPage() {
  const data = await getLatestOwnPostAnalysis();

  const initialAnalysis = data ? ownPostAnalysisRowToAnalysis(data) : null;
  const draftRow = initialAnalysis ? await getLatestDraftByAnalysisId(initialAnalysis.id) : null;
  const initialDrafts = draftRow ? ownPostDraftRowToDrafts(draftRow).result.drafts : [];
  const posts = initialAnalysis ? (await listAllOwnPosts()).map(ownPostRowToOwnPost).map(withMetrics) : [];
  const chatGptStats = initialAnalysis ? buildPostStats({ posts, insights: initialAnalysis.result.insights }) : "";

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-8">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">勝ちパターン分析</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          自分の投稿全体から、伸びる投稿の共通点をAIが抽出します。
        </p>
      </div>
      <WinningPatternsClient initialAnalysis={initialAnalysis} initialDrafts={initialDrafts} chatGptStats={chatGptStats} />
    </div>
  );
}
