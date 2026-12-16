export type OwnPostSource = "x_api" | "csv" | "screenshot" | "manual";

export interface OwnPost {
  id: string;
  source: OwnPostSource;
  text: string;
  postedAt: string | null;
  url: string | null;
  likeCount: number;
  repostCount: number;
  replyCount: number;
  quoteCount: number;
  impressionCount: number | null;
  urlClickCount: number | null;
  permalinkClickCount: number | null;
  detailExpandCount: number | null;
  appOpenCount: number | null;
  appInstallCount: number | null;
  followCount: number | null;
  mediaViewCount: number | null;
  mediaEngagementCount: number | null;
  isPromoted: boolean;
  /** Topic label; undefined/null until the post has been classified. */
  theme?: OwnPostTheme | null;
  /** Opening-line style label; undefined/null until classified. */
  hook?: OwnPostHook | null;
  createdAt: string;
}

/**
 * Just what the own-post list renders. The list ships every post to the
 * client for filtering, so keeping this slim keeps the page small.
 */
export type OwnPostListItem = Pick<
  OwnPost,
  "id" | "text" | "postedAt" | "url" | "likeCount" | "repostCount" | "replyCount" | "impressionCount" | "theme" | "hook"
>;

export type OwnPostTheme = "inv" | "fire" | "society" | "love" | "life" | "save" | "daily" | "community";
export type OwnPostHook = "ask" | "aruaru" | "data" | "claim" | "list" | "story" | "greet";

export type CharCountBucket = "0-50" | "51-100" | "101-150" | "151-200" | "201-280" | "281+";

export interface OwnPostMetrics {
  postId: string;
  engagementRate: number | null;
  likeRate: number | null;
  retweetRate: number | null;
  replyRate: number | null;
  clickThroughRate: number | null;
  followRate: number | null;
  engagementScore: number;
  dayOfWeek: number;
  hourOfDay: number;
  charCountBucket: CharCountBucket;
}

export interface OwnPostWithMetrics extends OwnPost {
  metrics: OwnPostMetrics;
}

export interface BucketStat {
  label: string;
  postCount: number;
  avgLikes: number;
  avgReposts: number;
}

/** Performance of one content category (theme or opening-line style). */
export interface ContentStat {
  key: string;
  label: string;
  postCount: number;
  avgLikes: number;
  medianLikes: number;
  avgReposts: number;
  /** Share of posts that got at least one repost (0-1). */
  repostedShare: number;
  /** Median of likes ÷ the account's recent baseline; null when no post has enough history. */
  relativeMedian: number | null;
  /** Share of posts at 3x+ of their baseline (0-1). */
  buzzShare: number | null;
}

export type BucketMetric = "avgLikes" | "avgReposts";

export interface DashboardKpis {
  totalPosts: number;
  totalImpressions: number;
  totalEngagements: number;
  avgLikes: number;
  medianLikes: number;
  avgReposts: number;
  /** Share of posts that got at least one repost (0-1). Most posts get none. */
  repostedPostShare: number;
  avgImpressionsPerPost: number;
  bestHourByLikes: number | null;
  bestHourByReposts: number | null;
  bestDayByLikes: number | null;
  bestDayByReposts: number | null;
  totalFollowsGained: number;
  periodStart: string | null;
  periodEnd: string | null;
}

export interface PostBrief {
  id: string;
  text: string;
  createdAt: string | null;
  likes: number;
  retweets: number;
  charCount: number;
}

export interface AccountSummary {
  postCount: number;
  dateRangeStart: string | null;
  dateRangeEnd: string | null;
  avgLikes: number;
  medianLikes: number;
  avgReposts: number;
  repostedPostShare: number;
}

export interface KeywordStat {
  keyword: string;
  occurrences: number;
  avgLikes: number;
  avgReposts: number;
}

export interface AnalyzeRequest {
  summary: AccountSummary;
  /** Top posts by likes (resonated). */
  topPosts: PostBrief[];
  /** Top posts by reposts (spread). */
  topRepostedPosts: PostBrief[];
  bottomPosts: PostBrief[];
  hourBuckets: BucketStat[];
  dayOfWeekBuckets: BucketStat[];
  charCountBuckets: BucketStat[];
  topKeywords: KeywordStat[];
}

export type WinningPatternCategory = "timing" | "content" | "format" | "engagement" | "growth";

export interface WinningPattern {
  id: string;
  title: string;
  description: string;
  evidence: string;
  category: WinningPatternCategory;
}

export interface AnalyzeResponse {
  insights: WinningPattern[];
  generatedAt: string;
}

export interface SuggestRequest {
  post: PostBrief;
  accountSummary: AccountSummary;
}

export interface PostImprovement {
  issue: string;
  suggestion: string;
  expectedImpact: string;
}

export interface SuggestResponse {
  improvements: PostImprovement[];
}

export interface GenerateRequest {
  insights: WinningPattern[];
  topPosts: PostBrief[];
  accountSummary: AccountSummary;
}

export interface PostDraft {
  id: string;
  text: string;
  rationale: string;
  basedOnPattern: string;
  /** Set when the owner marks the draft as posted on X (ISO time); null or absent = not posted yet. */
  postedAt?: string | null;
}

export interface GenerateOwnResponse {
  drafts: PostDraft[];
}

export interface ExtractPostResponse {
  text: string | null;
  createdAt: string | null;
  impressions: number | null;
  retweets: number | null;
  likes: number | null;
  bookmarks: number | null;
}

export type CsvRejectionReason =
  | "missing-text"
  | "missing-timestamp"
  | "missing-engagement-fields"
  | "unparseable-timestamp";

export interface CsvValidationIssue {
  rowIndex: number;
  reason: CsvRejectionReason;
}

export interface CsvParseResult {
  posts: OwnPost[];
  totalRows: number;
  acceptedRows: number;
  rejectedRows: CsvValidationIssue[];
}
