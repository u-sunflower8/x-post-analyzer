"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import {
  BarChart2,
  BadgeCheck,
  Bookmark,
  Heart,
  MessageCircle,
  Monitor,
  MoreHorizontal,
  Repeat2,
  Share,
  Smartphone,
  WrapText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MAX_WEIGHT, PHONE_LINE_CHARS, breakAtPhrases, checkLines, phraseBefore, textStats, timelineCut } from "@/lib/x-text/xText";

type Device = "phone" | "pc";

/**
 * Sizes of X's post text. Phone: iPhone (390px wide) with the 40px avatar beside the text on
 * the timeline; the detail view puts the text under the avatar at a larger size. PC: the 600px
 * center column. These are close approximations, not X's exact layout.
 */
const LAYOUT: Record<Device, { frame: number; timelineFont: number; detailFont: number }> = {
  phone: { frame: 390, timelineFont: 15, detailFont: 17 },
  pc: { frame: 600, timelineFont: 15, detailFont: 17 },
};

/** X does not keep Japanese phrases together: it wraps wherever the line is full. */
const X_TEXT_STYLE: React.CSSProperties = {
  fontFamily:
    // Japanese glyphs must be full-width like Hiragino on an iPhone; "Yu Gothic UI" has narrow kana.
    '-apple-system, BlinkMacSystemFont, "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Segoe UI", "Yu Gothic", YuGothic, Meiryo, sans-serif',
  fontFeatureSettings: "normal",
  whiteSpace: "pre-wrap",
  wordBreak: "normal",
  overflowWrap: "break-word",
  textWrap: "wrap",
  lineHeight: 1.33,
  color: "#0f1419",
};

const TOKEN_RE = /(https?:\/\/[^\s　]+|[#＃][^\s　#＃]+)/g;

function shortUrl(url: string) {
  const bare = url.replace(/^https?:\/\/(www\.)?/, "");
  return bare.length > 25 ? `${bare.slice(0, 25)}…` : bare;
}

function PostText({ text, fontSize }: { text: string; fontSize: number }) {
  const parts = text.split(TOKEN_RE);
  return (
    <div style={{ ...X_TEXT_STYLE, fontSize }}>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <span key={i} style={{ color: "#1d9bf0" }}>
            {part.startsWith("http") ? shortUrl(part) : part}
          </span>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </div>
  );
}

function Avatar({ name }: { name: string }) {
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
      {Array.from(name)[0] ?? "?"}
    </div>
  );
}

function NameRow({ name, handle, time }: { name: string; handle: string; time?: string }) {
  return (
    <div className="flex min-w-0 items-center gap-1 text-[15px]" style={{ fontFamily: X_TEXT_STYLE.fontFamily }}>
      <span className="truncate font-bold text-[#0f1419]">{name}</span>
      <BadgeCheck className="h-4 w-4 shrink-0 fill-[#1d9bf0] text-white" aria-label="認証バッジ" />
      <span className="truncate text-[#536471]">
        @{handle}
        {time && ` · ${time}`}
      </span>
      <MoreHorizontal className="ml-auto h-4 w-4 shrink-0 text-[#536471]" />
    </div>
  );
}

function Actions({ spread }: { spread?: boolean }) {
  const icons = [MessageCircle, Repeat2, Heart, BarChart2];
  return (
    <div className={`mt-3 flex items-center text-[#536471] ${spread ? "justify-around border-y border-[#eff3f4] py-3" : "justify-between"}`}>
      {icons.map((Icon, i) => (
        <Icon key={i} className="h-[18px] w-[18px]" />
      ))}
      <span className="flex gap-3">
        <Bookmark className="h-[18px] w-[18px]" />
        <Share className="h-[18px] w-[18px]" />
      </span>
    </div>
  );
}

function nowLabel() {
  return new Date().toLocaleString("ja-JP", {
    timeZone: "Asia/Tokyo",
    hour: "numeric",
    minute: "2-digit",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

const PROFILE = { name: "あなた", handle: "your_account" };

/**
 * How much to shrink a `frame`-wide preview so it fits its container. On a phone the 390px
 * frame is wider than the screen; shrinking it as a whole (CSS zoom) keeps the lines wrapping
 * where X would wrap them, and the whole post stays in view without scrolling sideways.
 */
function useFitScale(frame: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setScale(Math.min(1, el.clientWidth / frame));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [frame]);
  return { ref, scale };
}

export function XPostPreview({ text, onTextChange }: { text: string; onTextChange?: (value: string) => void }) {
  const [device, setDevice] = useState<Device>("phone");
  const stats = useMemo(() => textStats(text), [text]);
  const cut = useMemo(() => timelineCut(text), [text]);
  const lines = useMemo(() => checkLines(text, PHONE_LINE_CHARS).filter((l) => l.wraps), [text]);
  const layout = LAYOUT[device];
  const { ref: fitRef, scale: fitScale } = useFitScale(layout.frame);
  const frameStyle: React.CSSProperties = { width: layout.frame, maxWidth: "none", zoom: fitScale };
  const timelineText = cut === null ? text.trim() : text.slice(0, cut).trim();
  const fixed = useMemo(() => breakAtPhrases(text), [text]);
  const canFix = onTextChange && fixed !== text;

  const { composition } = stats;
  const ratio = (n: number) => (stats.chars > 0 ? `${((n / stats.chars) * 100).toFixed(1)}%` : "-");
  const rows: [string, string][] = [
    ["ひらがな", ratio(composition.hiragana)],
    ["漢字", ratio(composition.kanji)],
    ["カタカナ", ratio(composition.katakana)],
    ["英数字（半角）", ratio(composition.halfAlnum)],
    ["英数字（全角）", ratio(composition.fullAlnum)],
    ["その他（句読点・記号・絵文字など）", ratio(composition.other)],
  ];

  return (
    <Card className="border-border">
      <CardContent className="space-y-6">
        <div className="space-y-6">
          {/* ---- preview ---- */}
          <Tabs defaultValue="timeline" className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <TabsList>
                <TabsTrigger value="timeline">タイムライン表示</TabsTrigger>
                <TabsTrigger value="detail">詳細表示</TabsTrigger>
              </TabsList>
              <div className="ml-auto flex gap-1">
                <Button
                  size="sm"
                  variant={device === "phone" ? "default" : "outline"}
                  onClick={() => setDevice("phone")}
                  aria-pressed={device === "phone"}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  スマホ</Button>
                <Button size="sm" variant={device === "pc" ? "default" : "outline"} onClick={() => setDevice("pc")} aria-pressed={device === "pc"}>
                  <Monitor className="h-3.5 w-3.5" />
                  PC
                </Button>
              </div>
            </div>

            <div ref={fitRef} className="overflow-x-hidden pt-2">
              <TabsContent value="timeline">
                <div className="rounded-xl border border-[#eff3f4] bg-white px-4 py-3" style={frameStyle}>
                  <div className="flex gap-2">
                    <Avatar name={PROFILE.name} />
                    <div className="min-w-0 flex-1">
                      <NameRow name={PROFILE.name} handle={PROFILE.handle} time="今" />
                      {text.trim() ? (
                        <>
                          <PostText text={timelineText} fontSize={layout.timelineFont} />
                          {cut !== null && <span style={{ ...X_TEXT_STYLE, color: "#1d9bf0", fontSize: layout.timelineFont }}>さらに表示</span>}
                        </>
                      ) : (
                        <p className="text-[15px] text-[#536471]">いまどうしてる？</p>
                      )}
                      <Actions />
                    </div>
                  </div>
                </div>
              </TabsContent>
              <TabsContent value="detail">
                <div className="rounded-xl border border-[#eff3f4] bg-white px-4 py-3" style={frameStyle}>
                  <div className="flex items-center gap-2">
                    <Avatar name={PROFILE.name} />
                    <div className="min-w-0 flex-1">
                      <NameRow name={PROFILE.name} handle={PROFILE.handle} />
                    </div>
                  </div>
                  <div className="mt-3">
                    {text.trim() ? (
                      <PostText text={text.trim()} fontSize={layout.detailFont} />
                    ) : (
                      <p className="text-[17px] text-[#536471]">いまどうしてる？</p>
                    )}
                  </div>
                  <p className="mt-3 text-[15px] text-[#536471]" style={{ fontFamily: X_TEXT_STYLE.fontFamily }}>
                    {nowLabel()}
                  </p>
                  <Actions spread />
                </div>
              </TabsContent>
            </div>
            <p className="text-xs text-muted-foreground">
              画面の幅と文字の大きさは、iPhone（幅390px）とPCのXに近づけた目安です。機種や文字サイズの設定で、折り返す位置は少し変わります。
              {fitScale < 1 && "画面に収まるように、全体を縮小して表示しています（折り返す位置はそのままです）。"}</p>
          </Tabs>

          {/* ---- counts ---- */}
          <div className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs text-muted-foreground">X上の文字数</p>
              <p className={`text-3xl font-bold ${stats.overLimit ? "text-destructive" : "text-primary"}`}>
                {stats.xCount}
                <span className="ml-1 text-sm font-medium text-muted-foreground">/ {MAX_WEIGHT / 2}字</span>
              </p>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className={`h-full ${stats.overLimit ? "bg-destructive" : "bg-primary"}`}
                  style={{ width: `${Math.min(100, (stats.weight / MAX_WEIGHT) * 100)}%` }}
                />
              </div>
              {stats.overLimit && (
                <p className="mt-1 text-xs text-destructive">
                  140字を超えています。Premiumでないと投稿できません。Premiumでも、タイムラインでは「さらに表示」で折りたたまれます。</p>
              )}
            </div>
            <dl className="space-y-1">
              {[
                ["テキスト文字数", `${stats.chars}字`],
                ["改行", `${stats.lineBreaks}回`],
                ["リンク", `${stats.links}個`],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="font-medium text-foreground">{v}</dd>
                </div>
              ))}
            </dl>
            <details className="sm:col-span-2">
              <summary className="cursor-pointer text-xs text-muted-foreground">文字の構成比率・数え方</summary>
              <dl className="mt-2 space-y-1 text-xs">
                {rows.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="font-medium text-foreground">{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-2 rounded-md bg-secondary px-2 py-1.5 text-xs text-secondary-foreground">
                Xの数え方：全角1字、半角0.5字、改行0.5字、URLは長さに関係なく11.5字、絵文字1字。</p>
            </details>
          </div>
        </div>

        {/* ---- line breaks ---- */}
        {text.trim() && (
          <div className="space-y-3 rounded-lg border border-border bg-white p-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <WrapText className="h-4 w-4 text-primary" />
              <p className="font-medium text-foreground">改行の位置（スマホ）</p>
              {canFix && (
                <Button size="sm" variant="outline" className="ml-auto" onClick={() => onTextChange(fixed)}>
                  文節の切れ目で改行する</Button>
              )}
            </div>
            {lines.length === 0 ? (
              <p className="text-secondary-foreground">
                どの行も1行（全角{PHONE_LINE_CHARS}字ほど）に収まっています。自分で入れた改行の位置のまま表示されます。</p>
            ) : (
              <>
                <p className="text-secondary-foreground">
                  スマホでは1行に全角{PHONE_LINE_CHARS}字ほどしか入らず、それを超えるとXが勝手に折り返します。次の{lines.length}行は、折り返す位置を自分で決めると読みやすくなります。</p>
                <ul className="space-y-2">
                  {lines.map((line) => (
                    <li key={line.index} className="rounded-md bg-muted/50 px-3 py-2">
                      <p className="break-all text-foreground">
                        {line.text.slice(0, line.wrapAt!)}
                        <span className="mx-0.5 rounded bg-chart-2 px-0.5 text-white">｜</span>
                        {line.text.slice(line.wrapAt!)}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {line.splitsWord ? "単語の途中で折り返されます。" : "単語の切れ目で折り返されますが、文節の途中かもしれません。"}
                        {line.suggestAt !== null && (
                          <>
                            おすすめは「{phraseBefore(line.text, line.suggestAt)}」のあとで改行することです。</>
                        )}
                      </p>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <p className="text-xs text-muted-foreground">
              あなたの過去の投稿では、121〜200字の投稿のうち、どの行も20字以内に収めた投稿の自分比の中央値は2.00倍（19件）、そうでない投稿は1.25倍（81件）でした。件数が少ないので、点数には入れず、読みやすさの目安として出しています。</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
