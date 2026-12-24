// Keeps figures readable inside Arabic text. A browser lays out `0.9557 ± 0.0353` or
// `1920×1080` right to left there, which swaps the two numbers. formatClaim() isolates the
// figures it prints; this does the same for the figures typed into longer prose.

const LRI = '\u2066'
const PDI = '\u2069'

const NUMBER = String.raw`\d+(?:[.,]\d+)*%?`
/** `a ± b` or `a×b` (with a Latin unit such as AUROC after it), or a signed number. */
const FIGURE = new RegExp(
  String.raw`(?<![\w.])(?:[+\-]?${NUMBER}[ \u00a0]?[±×][ \u00a0]?${NUMBER}(?: [A-Z][A-Za-z0-9@%]+)?|[+\-]${NUMBER})`,
  'g',
)
/** Text that must stay as it is: already isolated runs, code, and URLs. */
const KEEP = /(\u2066[^\u2069]*\u2069|```[\s\S]*?```|`[^`]*`|https?:\/\/\S+)/

/** Applies a change to the running text only. */
function mapProse(text: string, change: (part: string) => string): string {
  return text
    .split(KEEP)
    .map((part, i) => (i % 2 === 1 ? part : change(part)))
    .join('')
}

export function isolateFigures(text: string): string {
  return mapProse(text, (part) => part.replace(FIGURE, (figure) => `${LRI}${figure}${PDI}`))
}

/** German and French put a space before `%`; this keeps the sign on the line of its number. */
export function keepPercentWithNumber(text: string): string {
  return mapProse(text, (part) => part.replace(/(\d) %/g, '$1\u00a0%'))
}
