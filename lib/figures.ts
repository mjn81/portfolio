/**
 * Tables and diagrams inside a post's Markdown, as on Shaya.
 *
 * A table is an ordinary Markdown table with a bold line above it as its caption. A diagram is a short text block:
 *
 *   :::diagram
 *   type: steps
 *   title: How a request reaches the model
 *   - Retrieve | Find the five closest chunks.
 *   - Rerank | Keep the two that answer the question.
 *   :::
 *
 * Types: steps (an ordered process), cycle (a loop), matrix (two criteria, four boxes), levels (layers that build on
 * each other) and bars (numbers from the source, compared on one scale: "- Name | 120 ms").
 *
 * Plain lines instead of JSON or a code fence: the whole post travels inside a JSON string, and quotes or back-ticks
 * are what models get wrong. The site draws the diagram from this data, so its words stay real text. Pure.
 */

export const DIAGRAM_TYPES = ["steps", "cycle", "matrix", "levels", "bars"] as const
export type DiagramType = (typeof DIAGRAM_TYPES)[number]
export type DiagramItem = { title: string; note?: string; value?: number; unit?: string }
export type Diagram = {
  type: DiagramType
  title: string
  items: DiagramItem[]
  /** matrix only: what grows along each axis */
  axisX?: string
  axisY?: string
  /** matrix: 1-based box to emphasise */
  highlight?: number
}

/** Items each type can hold and still be readable. */
export const DIAGRAM_ITEMS: Record<DiagramType, [number, number]> = { steps: [3, 7], cycle: [3, 6], matrix: [4, 4], levels: [3, 5], bars: [2, 8] }

const MAX = { title: 90, item: 48, note: 120, axis: 40, columns: 6, rows: 10, cell: 140 }
/** One of each at most; a post with more is a slide deck. */
const MAX_PER_POST = { table: 1, diagram: 1 }

export type Figure = { kind: "diagram"; diagram: Diagram } | { kind: "table"; caption: string; rows: string[][] }
export type Segment = { kind: "text"; markdown: string } | Figure

const plain = (s: string) => s.replace(/\*\*|__|`/g, "").replace(/\s+/g, " ").trim()
/** Matrix boxes in drawing order: top row first, the low side of the horizontal axis first in each row. */
const BOXES = ["x low, y high", "x high, y high", "x low, y low", "x high, y low"]
function boxOf(s: string): number {
  const x = s.match(/\bx\s*[:=]?\s*(low|high)\b/i)?.[1].toLowerCase()
  const y = s.match(/\by\s*[:=]?\s*(low|high)\b/i)?.[1].toLowerCase()
  return BOXES.indexOf(`x ${x}, y ${y}`)
}

/** "120 ms", "1,200", "3.5x", "42%" -> value and unit. Null when the note does not start with a number. */
function measure(note: string | undefined): { value: number; unit: string } | null {
  const m = note?.match(/^\s*([-+]?\d[\d,]*(?:\.\d+)?)\s*(.{0,16})$/)
  if (!m) return null
  const value = Number(m[1].replace(/,/g, ""))
  return Number.isFinite(value) ? { value, unit: m[2].trim() } : null
}

export function parseDiagram(lines: string[]): Diagram | null {
  const head: Record<string, string> = {}
  const items: DiagramItem[] = []
  const boxes: number[] = []
  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue
    const item = line.match(/^(?:[-*•]|\d+[.)])\s+(.+)$/)
    if (item) {
      const box = item[1].match(/^\[([^\]]*)\]\s*/)
      boxes.push(box ? boxOf(box[1]) : -1)
      const [title, ...rest] = item[1].slice(box?.[0].length ?? 0).split("|").map(plain)
      const note = rest.join(" ").trim()
      items.push({ title, ...(note ? { note } : {}) })
      continue
    }
    const kv = line.match(/^([a-zA-Z]+)\s*:\s*(.+)$/)
    if (!kv) return null
    head[kv[1].toLowerCase()] = plain(kv[2])
  }
  const type = head.type?.toLowerCase() as DiagramType
  if (!DIAGRAM_TYPES.includes(type) || !head.title || head.title.length > MAX.title) return null
  const [min, max] = DIAGRAM_ITEMS[type]
  if (items.length < min || items.length > max) return null
  if (items.some((i) => !i.title || i.title.length > MAX.item || (i.note?.length ?? 0) > MAX.note)) return null
  const d: Diagram = { type, title: head.title, items }
  if (type === "matrix") {
    if (!head.x || !head.y || head.x.length > MAX.axis || head.y.length > MAX.axis) return null
    d.axisX = head.x
    d.axisY = head.y
    // Every box named exactly once, or the diagram would say something the post does not.
    if (new Set(boxes).size !== 4 || boxes.includes(-1)) return null
    d.items = BOXES.map((_, i) => items[boxes.indexOf(i)])
    const h = boxOf(head.highlight ?? "")
    if (h >= 0) d.highlight = h + 1
  }
  if (type === "bars") {
    // Every bar needs a number, all on one unit, none negative: otherwise the lengths would lie.
    const m = items.map((i) => measure(i.note))
    if (m.some((x) => !x || x.value < 0) || new Set(m.map((x) => x!.unit.toLowerCase())).size > 1 || !m.some((x) => x!.value > 0)) return null
    d.items = items.map((i, n) => ({ title: i.title, value: m[n]!.value, unit: m[n]!.unit }))
  }
  return d
}

export function diagramToMarkdown(d: Diagram): string {
  return [
    ":::diagram",
    `type: ${d.type}`,
    `title: ${d.title}`,
    ...(d.type === "matrix" ? [`x: ${d.axisX ?? ""}`, `y: ${d.axisY ?? ""}`, ...(d.highlight ? [`highlight: ${BOXES[d.highlight - 1]}`] : [])] : []),
    ...d.items.map((i, n) => {
      const note = d.type === "bars" ? `${i.value}${i.unit ? ` ${i.unit}` : ""}` : i.note
      return `- ${d.type === "matrix" ? `[${BOXES[n]}] ` : ""}${i.title}${note ? ` | ${note}` : ""}`
    }),
    ":::",
  ].join("\n")
}

const isRow = (l: string) => /^\s*\|.*\|\s*$/.test(l)
const isDivider = (l: string) => /^\s*\|(\s*:?-+:?\s*\|)+\s*$/.test(l)
const cells = (l: string) =>
  l
    .trim()
    .replace(/\\\|/g, "/")
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((c) => c.trim())

/** Header first. Null when the rows do not form a usable table. */
function parseTable(lines: string[]): string[][] | null {
  if (lines.length < 4 || !isDivider(lines[1])) return null
  const rows = lines.filter((_, i) => i !== 1).map(cells)
  const cols = rows[0].length
  if (cols < 2 || cols > MAX.columns || rows.length - 1 > MAX.rows) return null
  if (rows.some((r, i) => r.length !== cols || (i > 0 && !r[0])) || rows[0].slice(1).some((c) => !c)) return null
  if (rows.flat().some((c) => c.length > MAX.cell || isDivider(`|${c}|`))) return null
  return rows
}

const tableToMarkdown = (caption: string, rows: string[][]) =>
  [`**${caption}**`, "", `| ${rows[0].join(" | ")} |`, `|${" --- |".repeat(rows[0].length)}`, ...rows.slice(1).map((r) => `| ${r.join(" | ")} |`)].join("\n")

const CAPTION = /^\s*(?:\*\*|__)([^*_].*?)(?:\*\*|__)\s*:?\s*$/
const FENCE = /^\s*(```|~~~)/

/** Split Markdown into text and well-formed figures; malformed figures are left out. Code blocks stay text. */
export function splitFigures(markdown: string): Segment[] {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n")
  const out: Segment[] = []
  let text: string[] = []
  let fence: string | null = null
  const flush = () => {
    const md = text.join("\n").replace(/\n{3,}/g, "\n\n").trim()
    if (md) out.push({ kind: "text", markdown: md })
    text = []
  }
  for (let i = 0; i < lines.length; i++) {
    const f = lines[i].match(FENCE)?.[1]
    if (fence || f) {
      if (f && (!fence || f === fence)) fence = fence ? null : f
      text.push(lines[i])
      continue
    }
    if (/^\s*:::\s*diagram\b/i.test(lines[i])) {
      let end = i + 1
      while (end < lines.length && !/^\s*:::\s*$/.test(lines[end]) && !/^#{1,6}\s/.test(lines[end])) end++
      const closed = end < lines.length && /^\s*:::\s*$/.test(lines[end])
      const diagram = closed ? parseDiagram(lines.slice(i + 1, end)) : null
      if (diagram) {
        flush()
        out.push({ kind: "diagram", diagram })
      }
      i = closed ? end : end - 1
      continue
    }
    if (isRow(lines[i])) {
      let end = i
      while (end < lines.length && isRow(lines[end])) end++
      const rows = parseTable(lines.slice(i, end))
      let at = text.length - 1
      while (at >= 0 && !text[at].trim()) at--
      const caption = at >= 0 ? text[at].match(CAPTION)?.[1].replace(/:\s*$/, "").trim() : undefined
      if (caption) text.length = at
      if (rows && caption && caption.length <= MAX.title) {
        flush()
        out.push({ kind: "table", caption, rows })
      }
      i = end - 1
      continue
    }
    text.push(lines[i])
  }
  flush()
  return out
}

export const segmentToMarkdown = (s: Segment) => (s.kind === "text" ? s.markdown : s.kind === "diagram" ? diagramToMarkdown(s.diagram) : tableToMarkdown(s.caption, s.rows))

/** Keep well-formed figures up to the per-post limit (none when `allow` is false) and drop the rest. */
export function cleanFigures(markdown: string, allow = true): string {
  const left = { ...MAX_PER_POST }
  return splitFigures(markdown)
    .filter((s) => s.kind === "text" || (allow && left[s.kind]-- > 0))
    .map(segmentToMarkdown)
    .join("\n\n")
}

/** The post without its figures, for checks that read prose only. */
export const withoutFigures = (markdown: string) => cleanFigures(markdown, false)

/** "table 4x3, steps 5": what a post's figures are, for the Telegram note. */
export const figureShape = (markdown: string) =>
  splitFigures(markdown)
    .flatMap((s) => (s.kind === "text" ? [] : [s.kind === "table" ? `table ${s.rows.length - 1}x${s.rows[0].length}` : `${s.diagram.type} ${s.diagram.items.length}`]))
    .join(", ")
