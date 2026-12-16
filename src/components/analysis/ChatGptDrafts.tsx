"use client";

import { useState } from "react";
import { ClipboardPaste, Copy, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { composeChatGptRequest } from "@/lib/own-posts/chatgptDrafts";
import type { PostDraft } from "@/types/own-post";

/**
 * Make drafts in the ChatGPT app (no API cost), in two taps: 「コピーしてChatGPTを開く」 and,
 * after copying ChatGPT's answer, 「貼り付けて保存」. Laid out for a phone.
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
  const [manual, setManual] = useState(false);

  /**
   * One tap: copy the request, then the link opens ChatGPT (the app on a phone). The copy is
   * started inside the tap, which iPhone Safari requires, and the link is not held back for it.
   */
  function copyAndOpen() {
    navigator.clipboard
      .writeText(composeChatGptRequest({ stats, drafts, topic }))
      .then(() => toast.success("頼む文をコピーしました。ChatGPTに貼り付けて送ってください"))
      .catch(() => toast.error("コピーに失敗しました。もう一度押してください"));
  }

  async function save(text: string) {
    setSaving(true);
    try {
      const res = await fetch("/api/own-drafts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ analysisId, answer: text }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "保存に失敗しました");
      onSaved(body.drafts as PostDraft[]);
      setAnswer("");
      setManual(false);
      toast.success(`${body.added}本を下書きに保存しました`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "保存に失敗しました");
    } finally {
      setSaving(false);
    }
  }

  /** One tap: read ChatGPT's answer from the clipboard and save it. Falls back to a paste box. */
  async function pasteAndSave() {
    let text = "";
    try {
      text = await navigator.clipboard.readText();
    } catch {
      setManual(true);
      toast.error("貼り付けを読み取れませんでした。下の欄に貼り付けてください");
      return;
    }
    if (!text.trim()) {
      toast.error("ChatGPTの返事をコピーしてから押してください");
      return;
    }
    await save(text);
  }

  return (
    <div className="space-y-4 rounded-lg border border-primary/30 bg-primary/5 p-4 sm:p-5">
      <div>
        <h3 className="text-sm font-medium text-foreground">ChatGPTで投稿案を作る</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          ChatGPTのアプリで作るので、このアプリの料金はかかりません。</p>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-medium text-secondary-foreground">1. 頼む文をコピーして、ChatGPTで送る</p>
        <Input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="今回のお題（空欄でもOK。例: 年末の新NISA）"
          className="text-base sm:text-sm"
        />
        <Button size="sm" asChild>
          <a href="https://chatgpt.com/" target="_blank" rel="noreferrer" onClick={copyAndOpen}>
            <Copy className="h-3.5 w-3.5" />
            コピーしてChatGPTを開く
          </a>
        </Button>
        <p className="text-xs text-muted-foreground">
          頼む文には、テーマ別・型別の成績、最近よく伸びた投稿、改行のルールが入っています。</p>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-medium text-secondary-foreground">2. 返事をコピーして、ここに戻って保存する</p>
        <Button size="sm" onClick={pasteAndSave} disabled={saving}>
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ClipboardPaste className="h-3.5 w-3.5" />}
          貼り付けて保存
        </Button>
        <p className="text-xs text-muted-foreground">
          ChatGPTの返事のコードブロックにあるコピーボタンを押してから、戻ってきてください。iPhoneでは「ペースト」が出たら押します。</p>
        {manual ? (
          <div className="space-y-2">
            <Textarea
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="ChatGPTの返事（コードブロック）をそのまま貼り付け"
              rows={5}
              className="text-base sm:text-sm"
            />
            <Button size="sm" variant="outline" onClick={() => save(answer)} disabled={saving || !answer.trim()}>
              <Save className="h-3.5 w-3.5" />
              この内容で保存
            </Button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setManual(true)}
            className="text-xs text-muted-foreground underline underline-offset-2"
          >
            自分で貼り付ける
          </button>
        )}
        <p className="text-xs text-muted-foreground">
          スマホで1行に収まらない行は、保存するときに文節の切れ目で改行します。今までの投稿案は消えません。</p>
      </div>
    </div>
  );
}
