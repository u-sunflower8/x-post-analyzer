"use client";

import { useState } from "react";
import { Copy, ExternalLink, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { composeChatGptRequest } from "@/lib/own-posts/chatgptDrafts";
import type { PostDraft } from "@/types/own-post";

/**
 * Make drafts in the ChatGPT app (no API cost): copy the request, paste it into ChatGPT,
 * paste ChatGPT's answer back here. Laid out for a phone.
 */
export function ChatGptDrafts({
  analysisId,
  stats,
  drafts,
  onSaved,
}: {
  analysisId: string;
  stats: string;
  drafts: PostDraft[];
  onSaved: (drafts: PostDraft[]) => void;
}) {
  const [topic, setTopic] = useState("");
  const [answer, setAnswer] = useState("");
  const [saving, setSaving] = useState(false);

  async function copyRequest() {
    try {
      await navigator.clipboard.writeText(composeChatGptRequest({ stats, drafts, topic }));
      toast.success("コピーしました。ChatGPTに貼り付けてください");
    } catch {
      toast.error("コピーに失敗しました");
    }
  }

  async function save() {
    setSaving(true);
    try {
      const res = await fetch("/api/own-drafts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ analysisId, answer }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "保存に失敗しました");
      onSaved(body.drafts as PostDraft[]);
      setAnswer("");
      toast.success(`${body.added}本を保存しました`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "保存に失敗しました");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4 rounded-lg border border-primary/30 bg-primary/5 p-4 sm:p-5">
      <div>
        <h3 className="text-sm font-medium text-foreground">ChatGPTで投稿案を作る</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          ChatGPTのアプリで作るので、このアプリの料金はかかりません。スマホでも使えます。</p>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-medium text-secondary-foreground">1. 頼む文をコピーする</p>
        <Input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="今回のお題（空欄でもOK。例: 年末の新NISA）"
          className="text-base sm:text-sm"
        />
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={copyRequest}>
            <Copy className="h-3.5 w-3.5" />
            頼む文をコピー
          </Button>
          <Button size="sm" variant="outline" asChild>
            <a href="https://chatgpt.com/" target="_blank" rel="noreferrer">
              <ExternalLink className="h-3.5 w-3.5" />
              ChatGPTを開く
            </a>
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          頼む文には、テーマ別・型別の成績、最近よく伸びた投稿、改行のルールが入っています。</p>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-medium text-secondary-foreground">2. ChatGPTの返事を貼り付けて保存する</p>
        <Textarea
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder="ChatGPTの返事（コードブロック）をそのまま貼り付け"
          rows={5}
          className="text-base sm:text-sm"
        />
        <Button size="sm" onClick={save} disabled={saving || !answer.trim()}>
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          投稿案として保存
        </Button>
        <p className="text-xs text-muted-foreground">
          スマホで1行に収まらない行は、保存するときに文節の切れ目で改行します。今までの投稿案は消えません。</p>
      </div>
    </div>
  );
}
