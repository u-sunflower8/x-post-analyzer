import { Download } from "lucide-react";

const STEPS = [
  "PCでXを開く",
  "左のメニューの「もっと見る」から「設定とプライバシー」を開く",
  "「アカウント」を開く",
  "「データのアーカイブをダウンロード」を開く",
  "パスワードを入れて、「アーカイブをリクエスト」を押す",
];

/** How to get the full post history from X (free, every account), shown on the own-posts page. */
export function ArchiveGuide() {
  return (
    <details className="group mb-6 rounded-xl border border-border bg-card px-5 py-4 text-sm">
      <summary className="flex cursor-pointer list-none items-center gap-2 font-medium text-foreground">
        <Download className="h-4 w-4 text-primary" />
        Xの投稿履歴をまとめてダウンロードする方法<span className="ml-auto text-xs text-muted-foreground group-open:hidden">開く</span>
        <span className="ml-auto hidden text-xs text-muted-foreground group-open:inline">閉じる</span>
      </summary>

      <div className="mt-4 space-y-4 text-secondary-foreground">
        <p>
          過去の投稿を全部入れたいときは、Xの「データのアーカイブ」を使います。無料で、どのアカウントでも使えます。X APIで取ると1件ごとに料金がかかるので、まとめて入れるならこちらがおすすめです。</p>

        <ol className="list-decimal space-y-1 pl-5">
          {STEPS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>

        <ul className="list-disc space-y-1 pl-5">
          <li>準備ができるまで、ふつうは24〜48時間かかります。できたらメールとXの通知で知らせが来ます。</li>
          <li>
            同じ「データのアーカイブをダウンロード」の画面から、ZIPファイルをダウンロードします。ダウンロードできる期間は限られているので、知らせが来たら早めに保存してください。</li>
          <li>
            ZIPの中の <code className="rounded bg-muted px-1">data/tweets.js</code> に、本文・投稿日時・いいね数・リポスト数が入っています。表示回数は入っていません（このアプリは表示回数がなくても分析できます）。</li>
        </ul>

        <p className="rounded-lg bg-secondary px-3 py-2 text-xs">
          取り込みは、今のところこの画面からはできません。ZIPを展開したフォルダの場所をClaude Codeに伝えて、「アーカイブを取り込んで」と頼んでください（<code>scripts/import-x-archive.mjs</code>で取り込みます。返信とリポストは除き、ふつうの投稿だけを入れます）。</p>
      </div>
    </details>
  );
}
