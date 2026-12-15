"use client";

import { useState } from "react";
import { Copy, Loader2, Search, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ChatGptDrafts } from "@/components/analysis/ChatGptDrafts";
import type { PostDraft } from "@/types/own-post";
import { OpenInXButton } from "@/components/x-preview/OpenInXButton";

/** What the server hands to the drafts section (serializable). */
export type DraftsSectionData = {
  analysisId: string;
  /** The account's numbers for the ChatGPT request. */
  stats: string;
  initialDrafts: PostDraft[];
};

/**
 * Making post drafts: in the ChatGPT app (free), or with the OpenAI API (paid).
 * Each draft can be sent to the checker above with onCheck.
 */
export function DraftsSection({
  analysisId,
  stats,
  initialDrafts,
  onCheck,
}: DraftsSectionData & { onCheck: (text: string) => void }) {
  const [drafts, setDrafts] = useState<PostDraft[]>(initialDrafts);
  const [generating, setGenerating] = useState(false);

  async function runGenerate(force: boolean) {
    setGenerating(true);
    try {
      const res = await fetch("/api/own-generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ analysisId, force }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "生成に失敗しました");
      setDrafts(body.drafts as PostDraft[]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "生成に失敗しました");
    } finally {
      setGenerating(false);
    }
  }

  async function copyToClipboard(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("コピーしました");
    } catch {
      toast.error("コピーに失敗しました");
    }
  }

  return (
    <section className="space-y-4 border-t border-border pt-8" aria-labelledby="drafts-heading">
      <h2 id="drafts-heading" className="text-xl font-extrabold tracking-tight text-foreground">
        投稿案を作る
      </h2>

      <ChatGptDrafts analysisId={analysisId} stats={stats} drafts={drafts} onSaved={setDrafts} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-medium text-secondary-foreground">
          保存した投稿案{drafts.length > 0 ? `（${drafts.length}本・新しい順）` : ""}
        </h3>
        <Button onClick={() => runGenerate(drafts.length > 0)} disabled={generating} size="sm" variant="outline">
          {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
          {drafts.length > 0 ? "AIで作り直す（有料）" : "AIで作る（有料）"}
        </Button>
      </div>

      {drafts.length > 0 && (
        <div className="space-y-3">
          {[...drafts].reverse().map((draft) => (
            <Card key={draft.id} className="border-border">
              <CardContent className="space-y-2 pt-6">
                <p className="whitespace-pre-wrap text-sm text-foreground">{draft.text}</p>
                {draft.rationale && <p className="text-xs text-muted-foreground">根拠: {draft.rationale}</p>}
                {draft.basedOnPattern && (
                  <p className="text-xs text-muted-foreground/80">活用パターン: {draft.basedOnPattern}</p>
                )}
                <div className="flex flex-wrap gap-1">
                  <Button variant="ghost" size="sm" onClick={() => onCheck(draft.text)}>
                    <Search className="h-3.5 w-3.5" />
                    この案をチェック
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => copyToClipboard(draft.text)}>
                    <Copy className="h-3.5 w-3.5" />
                    コピー
                  </Button>
                  <OpenInXButton text={draft.text} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
