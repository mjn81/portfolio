import type { Diagram, DiagramItem } from "./figures"

/*
 * Diagrams drawn as HTML on the server, from their words (see lib/figures.ts). The words stay real text, so they can
 * be read, searched and copied, and the layout follows the figure's own width (container queries in site.css): the
 * same markup stacks on a phone and opens up in the article column. Colours come from the page palette.
 */

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

const text = (it: DiagramItem) => `<b class="fig-name">${esc(it.title)}</b>${it.note ? `<span class="fig-note">${esc(it.note)}</span>` : ""}`

function steps(items: DiagramItem[]) {
  const wide = items.length <= 4 ? " fig-steps--wide" : ""
  return `<ol class="fig-steps${wide}" style="--n:${items.length}">${items
    .map((it, i) => `<li><span class="fig-disc" aria-hidden="true">${i + 1}</span><span class="fig-text">${text(it)}</span></li>`)
    .join("")}</ol>`
}

/** A ring of numbered stops with arrows, and the stops listed beside it. */
function cycle(items: DiagramItem[]) {
  const S = 220
  const R = 84
  const n = items.length
  const angle = (i: number) => -90 + (i * 360) / n
  const at = (deg: number) => [S / 2 + R * Math.cos((deg * Math.PI) / 180), S / 2 + R * Math.sin((deg * Math.PI) / 180)].map((v) => v.toFixed(1))
  const gap = n > 4 ? 15 : 17
  const arcs = items
    .map((_, i) => {
      const end = angle(i + 1) - gap - 4
      const [x0, y0] = at(angle(i) + gap)
      const [x1, y1] = at(end)
      const [hx, hy] = at(end + 4)
      return `<path d="M${x0} ${y0}A${R} ${R} 0 0 1 ${x1} ${y1}" fill="none" class="fig-arc"/><path d="M-5 -6L5 0L-5 6z" class="fig-head" transform="translate(${hx} ${hy}) rotate(${(end + 94).toFixed(1)})"/>`
    })
    .join("")
  const stops = items
    .map((_, i) => {
      const [x, y] = at(angle(i))
      return `<circle cx="${x}" cy="${y}" r="17" class="fig-stop"/><text x="${x}" y="${(Number(y) + 6).toFixed(1)}" text-anchor="middle" class="fig-num">${i + 1}</text>`
    })
    .join("")
  return `<div class="fig-cycle"><svg viewBox="0 0 ${S} ${S}" aria-hidden="true">${arcs}${stops}</svg><ol class="fig-list">${items
    .map((it, i) => `<li><span class="fig-idx" aria-hidden="true">${i + 1}</span><span class="fig-text">${text(it)}</span></li>`)
    .join("")}</ol></div>`
}

function matrix(d: Diagram) {
  return `<div class="fig-matrix"><div class="fig-axis-y"><span>${esc(d.axisY ?? "")}</span></div><ul>${d.items
    .map((it, i) => `<li${d.highlight === i + 1 ? ' class="is-hot"' : ""}>${text(it)}</li>`)
    .join("")}</ul><div class="fig-axis-x"><span>${esc(d.axisX ?? "")}</span></div></div>`
}

/** Top level first; each row is a slice of one pyramid, so the sides stay straight whatever the text length. */
function levels(items: DiagramItem[]) {
  const n = items.length
  return `<ol class="fig-levels">${items
    .map((it, i) => {
      const top = (i / n) * 50
      const base = ((i + 1) / n) * 50
      const clip = `polygon(${50 - top}% 0,${50 + top}% 0,${50 + base}% 100%,${50 - base}% 100%)`
      return `<li><span class="fig-slice" aria-hidden="true" style="clip-path:${clip};--i:${i};--n:${n}"></span><span class="fig-text">${text(it)}</span></li>`
    })
    .join("")}</ol>`
}

const fmt = (v: number) => v.toLocaleString("en-US", { maximumFractionDigits: 2 })

/** One measure, one hue: bar length is the value on a zero baseline, the number is printed at its end. */
function bars(items: DiagramItem[]) {
  const max = Math.max(...items.map((i) => i.value ?? 0))
  return `<ul class="fig-bars">${items
    .map((it) => {
      const v = it.value ?? 0
      const label = `${fmt(v)}${it.unit ? ` ${esc(it.unit)}` : ""}`
      return `<li><span class="fig-bar-name">${esc(it.title)}</span><span class="fig-bar-track"><span class="fig-bar" style="--w:${max ? Math.max(v / max, v > 0 ? 0.015 : 0).toFixed(4) : 0}"></span><span class="fig-bar-value">${label}</span></span></li>`
    })
    .join("")}</ul>`
}

export function diagramHtml(d: Diagram): string {
  const body = d.type === "steps" ? steps(d.items) : d.type === "cycle" ? cycle(d.items) : d.type === "matrix" ? matrix(d) : d.type === "levels" ? levels(d.items) : bars(d.items)
  return `<figure class="fig fig--${d.type}"><figcaption>${esc(d.title)}</figcaption><div class="fig-body">${body}</div></figure>`
}
