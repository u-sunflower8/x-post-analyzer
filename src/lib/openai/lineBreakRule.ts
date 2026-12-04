import { PHONE_LINE_CHARS, breakAtPhrases } from "@/lib/x-text/xText";

/** Added to every prompt that writes a post, so the AI lays lines out for a phone screen. */
export const LINE_BREAK_RULE =
  `改行のルール: スマホのXでは1行に全角${PHONE_LINE_CHARS}字ほどしか入らず、それを超えると単語の途中でも勝手に折り返されて読みにくくなります。` +
  `そのため、1行は全角${PHONE_LINE_CHARS}字以内にし、改行は文節の切れ目（「は」「を」「に」「が」「で」「て」などの助詞のあと、読点「、」や句点「。」のあと）で入れてください。` +
  "単語や数字の途中（例:「投資｜信託」「100｜万円」）では絶対に改行しないでください。意味のまとまりごとに空行を入れて段落を分けてください。" +
  "改行は文字列の中で \\n として書いてください。";

/**
 * The AI does not always keep lines short, so as a last step any line that a phone would
 * still wrap by itself is broken at a 文節 boundary. Lines that already fit are left alone.
 */
export function fixLineBreaks<T extends { text: string }>(items: T[]): T[] {
  return items.map((item) => ({ ...item, text: breakAtPhrases(item.text) }));
}
