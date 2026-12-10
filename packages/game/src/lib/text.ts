/** Inline `code` spans of a level text (goal, story, hints), from backticks. */
export function inlineCode(text: string): { code: boolean; text: string }[] {
  return text
    .split("`")
    .map((piece, i) => ({ code: i % 2 === 1, text: piece }))
    .filter((p) => p.text !== "");
}
