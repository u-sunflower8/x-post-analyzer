/**
 * How X counts and shows a post's text.
 *
 * Counting follows twitter-text v3 (the library X uses): characters in the ranges below
 * weigh 1, everything else (Japanese, emoji, …) weighs 2, a URL always weighs 23, and a post
 * may weigh at most 280. In the units people use in Japan that is 半角0.5字・全角1字・URL 11.5字,
 * 上限140字 (Premium accounts can post longer, and X then folds it behind 「さらに表示」).
 */

export const MAX_WEIGHT = 280;
const URL_WEIGHT = 23;
const URL_RE = /https?:\/\/[^\s　]+/g;

const LIGHT_RANGES: [number, number][] = [
  [0x0000, 0x10ff],
  [0x2000, 0x200d],
  [0x2010, 0x201f],
  [0x2032, 0x2037],
];
const EMOJI_RE = /\p{Extended_Pictographic}/u;

const graphemes = new Intl.Segmenter("ja", { granularity: "grapheme" });
const words = new Intl.Segmenter("ja", { granularity: "word" });

function codePointWeight(cp: number): number {
  return LIGHT_RANGES.some(([lo, hi]) => cp >= lo && cp <= hi) ? 1 : 2;
}

/** Weight of a piece of text without URLs (an emoji sequence counts once, as 2). */
function plainWeight(text: string): number {
  let total = 0;
  for (const { segment } of graphemes.segment(text)) {
    if (EMOJI_RE.test(segment)) {
      total += 2;
      continue;
    }
    for (const ch of segment) total += codePointWeight(ch.codePointAt(0)!);
  }
  return total;
}

/** X's weighted length (0–280 for a normal post). */
export function weightedLength(text: string): number {
  const normalized = text.normalize("NFC");
  let total = 0;
  let last = 0;
  for (const m of normalized.matchAll(URL_RE)) {
    total += plainWeight(normalized.slice(last, m.index)) + URL_WEIGHT;
    last = m.index! + m[0].length;
  }
  return total + plainWeight(normalized.slice(last));
}

export interface TextComposition {
  hiragana: number;
  kanji: number;
  katakana: number;
  halfAlnum: number;
  fullAlnum: number;
  other: number;
}

export interface XTextStats {
  /** X上の文字数（全角1・半角0.5・URL 11.5）。 */
  xCount: number;
  weight: number;
  overLimit: boolean;
  /** 見たままの文字数（絵文字1つ＝1字）。 */
  chars: number;
  lineBreaks: number;
  links: number;
  composition: TextComposition;
}

export function textStats(text: string): XTextStats {
  const weight = weightedLength(text);
  const composition: TextComposition = { hiragana: 0, kanji: 0, katakana: 0, halfAlnum: 0, fullAlnum: 0, other: 0 };
  let chars = 0;
  for (const { segment } of graphemes.segment(text)) {
    if (segment === "\n" || segment === "\r\n") continue;
    chars += 1;
    if (/^[ぁ-ゟ]$/.test(segment)) composition.hiragana += 1;
    else if (/^[一-鿿㐀-䶿々]$/.test(segment)) composition.kanji += 1;
    else if (/^[゠-ヿ]$/.test(segment)) composition.katakana += 1;
    else if (/^[A-Za-z0-9]$/.test(segment)) composition.halfAlnum += 1;
    else if (/^[Ａ-Ｚａ-ｚ０-９]$/.test(segment)) composition.fullAlnum += 1;
    else composition.other += 1;
  }
  return {
    xCount: weight / 2,
    weight,
    overLimit: weight > MAX_WEIGHT,
    chars,
    lineBreaks: (text.match(/\n/g) ?? []).length,
    links: (text.match(URL_RE) ?? []).length,
    composition,
  };
}

/**
 * Where the timeline cuts a long post and adds 「さらに表示」: at the last line break or space
 * before the 280 limit (or at the limit itself if there is none). Returns null when the whole
 * post fits.
 */
export function timelineCut(text: string): number | null {
  if (weightedLength(text) <= MAX_WEIGHT) return null;
  let total = 0;
  let lastBreak = -1;
  const chars = Array.from(text);
  for (let i = 0; i < chars.length; i++) {
    total += plainWeight(chars[i]);
    if (total > MAX_WEIGHT) return lastBreak > 0 ? lastBreak : chars.slice(0, i).join("").length;
    if (chars[i] === "\n" || chars[i] === " " || chars[i] === "　") lastBreak = chars.slice(0, i).join("").length;
  }
  return null;
}

/* ---------- line breaks on a phone ---------- */

/**
 * About how many 全角 characters fit on one line of a post on a phone (iPhone width, 15px).
 * Past this X wraps the line by itself, even in the middle of a word.
 */
export const PHONE_LINE_CHARS = 20;

export interface LineCheck {
  /** 0-based line number in the post. */
  index: number;
  text: string;
  /** Width in 全角 characters (半角 = 0.5). */
  width: number;
  /** True when the line is wider than one phone line, so X will wrap it by itself. */
  wraps: boolean;
  /** Where X would wrap it (character offset in the line), when it wraps. */
  wrapAt: number | null;
  /** True when that wrap falls inside a word, e.g. 「投資|信託」. */
  splitsWord: boolean;
  /** A nicer place to break before the wrap (a 文節 boundary), when one exists. */
  suggestAt: number | null;
}

function lineWidth(text: string): number {
  return weightedLength(text) / 2;
}

/** Character offsets where a 文節 ends: after punctuation, or after hiragana when a non-hiragana word follows. */
function phraseBoundaries(line: string): number[] {
  const segs = Array.from(words.segment(line));
  const out: number[] = [];
  for (let i = 0; i < segs.length - 1; i++) {
    const prev = segs[i].segment;
    const next = segs[i + 1].segment;
    const at = segs[i + 1].index;
    const prevLast = Array.from(prev).at(-1) ?? "";
    const nextFirst = Array.from(next)[0] ?? "";
    const afterPunct = /[、。，．,.!?！？」』）)…ー〜~：:]/.test(prevLast) || /\s/.test(prevLast);
    const particleThenWord = /[ぁ-ゟ]/.test(prevLast) && !/[ぁ-ゟ\s、。！？!?」』）)ー〜]/.test(nextFirst);
    if (afterPunct || particleThenWord) out.push(at);
  }
  return out;
}

function wordStarts(line: string): Set<number> {
  const set = new Set<number>([0, line.length]);
  for (const s of words.segment(line)) set.add(s.index);
  return set;
}

/** Offset (in UTF-16 units) of the first character that no longer fits in `limit` 全角 characters. */
function overflowOffset(line: string, limit: number): number | null {
  let width = 0;
  let offset = 0;
  for (const { segment } of graphemes.segment(line)) {
    width += lineWidth(segment);
    if (width > limit) return offset;
    offset += segment.length;
  }
  return null;
}

export function checkLines(text: string, limit = PHONE_LINE_CHARS): LineCheck[] {
  return text.split("\n").map((line, index) => {
    const width = lineWidth(line);
    const wrapAt = overflowOffset(line, limit);
    if (wrapAt === null) {
      return { index, text: line, width, wraps: false, wrapAt: null, splitsWord: false, suggestAt: null };
    }
    const splitsWord = !wordStarts(line).has(wrapAt);
    const candidates = phraseBoundaries(line).filter((b) => b <= wrapAt && b >= line.length * 0.15);
    return { index, text: line, width, wraps: true, wrapAt, splitsWord, suggestAt: candidates.at(-1) ?? null };
  });
}

/**
 * Insert line breaks at 文節 boundaries so that no line is wider than `limit`.
 * Only lines that would wrap are touched; a line with no usable boundary is left as is.
 */
export function breakAtPhrases(text: string, limit = PHONE_LINE_CHARS): string {
  return text
    .split("\n")
    .map((line) => {
      const parts: string[] = [];
      let rest = line;
      for (let guard = 0; guard < 20; guard++) {
        const wrapAt = overflowOffset(rest, limit);
        if (wrapAt === null) break;
        const candidates = phraseBoundaries(rest).filter((b) => b <= wrapAt && b >= rest.length * 0.15 && b > 0);
        const at = candidates.at(-1);
        if (at === undefined) break;
        parts.push(rest.slice(0, at).trimEnd());
        rest = rest.slice(at).trimStart();
      }
      parts.push(rest);
      return parts.join("\n");
    })
    .join("\n");
}

/** The words just before `at` (at least `min` characters, whole words only), for pointing at a spot. */
export function phraseBefore(line: string, at: number, min = 6): string {
  const starts = Array.from(words.segment(line.slice(0, at)), (s) => s.index);
  let from = 0;
  for (let i = starts.length - 1; i >= 0; i--) {
    if (at - starts[i] >= min) {
      from = starts[i];
      break;
    }
  }
  return (from > 0 ? "…" : "") + line.slice(from, at);
}

/** One-line summary for a post: how many lines X will wrap by itself, and how many of those split a word. */
export function lineBreakSummary(text: string, limit = PHONE_LINE_CHARS) {
  const lines = checkLines(text, limit);
  const wrapping = lines.filter((l) => l.wraps);
  return { wrapping: wrapping.length, splitting: wrapping.filter((l) => l.splitsWord).length, lines };
}
