"use client";

import { useState } from "react";
import { Check, Copy, Loader2, Search, Undo2, Wand2 } from "lucide-react";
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
 * The saved drafts are the owner's draft box (X has no API for its own drafts): open one in X
 * when it is time to post, then mark it 「投稿した」. Each draft can be sent to the checker above.
 */
export function DraftsSection({
  analysisId,
  stats,
  initialDrafts,
  onCheck,
}: DraftsSectionData & { onCheck: (text: string) => void }) {
  const [drafts, setDrafts] = useState<PostDraft[]>(initialDrafts);
  const [generating, setGenerating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Newest first. Not-yet-posted drafts are the draft box; posted ones fold away below.
  const newestFirst = [...drafts].reverse();
  const unposted = newestFirst.filter((d) => !d.postedAt);
  const posted = newestFirst.filter((d) => d.postedAt);

  async function setPosted(draftId: string, isPosted: boolean) {
    setBusyId(draftId);
    try {
      const res = await fetch("/api/own-drafts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ analysisId, draftId, posted: isPosted }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "更新に失敗しました");
      setDrafts(body.drafts as PostDraft[]);
      toast.success(isPosted ? "投稿済みにしました" : "下書きに戻しました");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "更新に失敗しました");
    } finally {
      setBusyId(null);
    }
  }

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
          下書き{unposted.length > 0 ? `（${unposted.length}本・新しい順）` : ""}
        </h3>
        <Button onClick={() => runGenerate(drafts.length > 0)} disabled={generating} size="sm" variant="outline">
          {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
          {drafts.length > 0 ? "AIで作り直す（有料）" : "AIで作る（有料）"}
        </Button>
      </div>

      {drafts.length > 0 && (
        <div className="space-y-3">
          {unposted.length === 0 && (
            <p className="text-sm text-muted-foreground">まだ投稿していない下書きはありません。</p>
          )}
          {unposted.map((draft) => (
            <DraftCard
              key={draft.id}
              draft={draft}
              busy={busyId === draft.id}
              onCheck={onCheck}
              onCopy={copyToClipboard}
              onPosted={setPosted}
            />
          ))}
        </div>
      )}

      {posted.length > 0 && (
        <details className="rounded-lg border border-border bg-card/50 p-3">
          <summary className="cursor-pointer text-sm text-muted-foreground">投稿済み（{posted.length}本）</summary>
          <div className="mt-3 space-y-3">
            {posted.map((draft) => (
              <DraftCard
                key={draft.id}
                draft={draft}
                busy={busyId === draft.id}
                onCheck={onCheck}
                onCopy={copyToClipboard}
                onPosted={setPosted}
              />
            ))}
          </div>
        </details>
      )}
    </section>
  );
}

function DraftCard({
  draft,
  busy,
  onCheck,
  onCopy,
  onPosted,
}: {
  draft: PostDraft;
  busy: boolean;
  onCheck: (text: string) => void;
  onCopy: (text: string) => void;
  onPosted: (draftId: string, isPosted: boolean) => void;
}) {
  const isPosted = Boolean(draft.postedAt);
  return (
    <Card className={isPosted ? "border-border opacity-80" : "border-border"}>
      <CardContent className="space-y-2 pt-6">
        <p className="whitespace-pre-wrap break-words text-sm text-foreground">{draft.text}</p>
        {draft.rationale && <p className="text-xs text-muted-foreground">根拠: {draft.rationale}</p>}
        {draft.basedOnPattern && <p className="text-xs text-muted-foreground/80">活用パターン: {draft.basedOnPattern}</p>}
        {draft.postedAt && (
          <p className="text-xs text-muted-foreground">
            投稿済み（{new Date(draft.postedAt).toLocaleDateString("ja-JP")}）
          </p>
        )}
        <div className="flex flex-wrap gap-1">
          {!isPosted && <OpenInXButton text={draft.text} variant="outline" />}
          <Button variant="ghost" size="sm" onClick={() => onPosted(draft.id, !isPosted)} disabled={busy}>
            {busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : isPosted ? (
              <Undo2 className="h-3.5 w-3.5" />
            ) : (
              <Check className="h-3.5 w-3.5" />
            )}
            {isPosted ? "下書きに戻す" : "投稿した"}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onCheck(draft.text)}>
            <Search className="h-3.5 w-3.5" />
            この案をチェック
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onCopy(draft.text)}>
            <Copy className="h-3.5 w-3.5" />
            コピー
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
