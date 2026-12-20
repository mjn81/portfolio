"use client"

import { useEffect, useLayoutEffect, useRef, useState } from "react"

const HAIR =
  "M148 226 C138 196 136 160 152 136 C164 114 190 100 218 100 L212 84 C232 89 245 96 253 105 L262 90 C268 103 272 112 277 121 C292 140 294 182 278 226 L274 197 C268 188 262 181 255 177 L249 191 C243 179 234 171 223 168 L217 188 C208 177 196 171 184 172 L179 187 C173 181 166 179 158 181 L155 197 Z"
const STRANDS = "M178 128 C194 116 212 113 228 116 M236 130 C250 130 261 138 267 150 M194 146 C204 140 214 140 222 144"
const BODY =
  "M112 372 C138 360 164 352 184 344 L236 344 C256 352 282 360 308 372 C336 386 350 408 354 434 L354 441 L66 441 C70 408 84 386 112 372 Z"
const NECK = "M184 290 L182 346 Q210 366 238 346 L236 290 Z"
const FACE = "M150 170 L150 248 C150 288 176 310 210 310 C244 310 270 288 270 248 L270 170 Z"
const EAR_L = "M152 222 C130 210 124 254 152 258"
const EAR_R = "M268 222 C290 210 296 254 268 258"

/** Moves every x,y pair of an absolute path. */
function mapPath(d: string, fn: (x: number, y: number) => [number, number]) {
  const nums = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number)
  const out: string[] = []
  for (let i = 0; i < nums.length; i += 2) {
    const [x, y] = fn(nums[i], nums[i + 1])
    out.push(x.toFixed(2), y.toFixed(2))
  }
  let k = 0
  return d.replace(/-?\d+(\.\d+)?/g, () => out[k++])
}

/**
 * Bends the hair without moving where it meets the head: a point moves in
 * proportion to how far above the hairline it sits, so the fringe and sides
 * stay on the forehead and only the tips sway.
 */
const bend = (d: string, dx: number, dy: number) =>
  mapPath(d, (x, y) => {
    const w = Math.max(0, Math.min(1, (150 - y) / 66)) ** 1.6
    return [x + dx * w, y + dy * w]
  })

// The head is drawn at 1.14x about the neck. This is its jaw in the body's own
// coordinates, nudged down, so the head's shadow lands on the neck as one shape.
const CHIN_SHADOW = mapPath(FACE, (x, y) => [210 + 1.14 * (x - 210) + 6, 336 + 1.14 * (y - 330) + 15])

function spiral(cx: number, cy: number) {
  let d = ""
  for (let i = 0; i <= 44; i++) {
    const t = (i / 44) * Math.PI * 4.2
    const r = 1 + t * 1.25
    d += `${i ? "L" : "M"}${(cx + Math.cos(t) * r).toFixed(2)} ${(cy + Math.sin(t) * r).toFixed(2)} `
  }
  return d
}

function star(r: number) {
  let d = ""
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2
    const rr = i % 2 ? r * 0.45 : r
    d += `${i ? "L" : "M"}${(Math.cos(a) * rr).toFixed(2)} ${(Math.sin(a) * rr).toFixed(2)} `
  }
  return d + "Z"
}

type Dot = [number, number]
type Dots = { body: Dot[]; chin: Dot[]; face: Dot[]; hair: Dot[] }

/**
 * Works out the halftone dots for every shadow on the figure. A dot is kept only
 * if the whole of it fits inside its shadow area, so no dot is ever cut in half
 * at an edge. Uses the browser's own geometry (isPointInFill) on hidden paths.
 */
function computeDots(svgEl: SVGSVGElement): Dots {
  const NS = "http://www.w3.org/2000/svg"
  const made: SVGPathElement[] = []
  const mk = (d: string, stroke = 0) => {
    const p = document.createElementNS(NS, "path")
    p.setAttribute("d", d)
    p.setAttribute("fill", "#000")
    if (stroke) {
      p.setAttribute("stroke", "#000")
      p.setAttribute("stroke-width", String(stroke))
    }
    p.setAttribute("visibility", "hidden")
    svgEl.appendChild(p)
    made.push(p)
    return p
  }
  const pt = (x: number, y: number) => new DOMPoint(x, y)
  const body = mk(BODY)
  const neck = mk(NECK)
  const chin = mk(CHIN_SHADOW)
  const face = mk(FACE)
  const hair = mk(HAIR)
  const hairEdge = mk(HAIR, 10)
  const ring = (r: number) => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, -r * 0.7]]
  const grid = (step: number, r: number, [x0, x1, y0, y1]: number[], inside: (x: number, y: number) => boolean) => {
    const out: Dot[] = []
    const probe = ring(r)
    for (let y = Math.floor(y0 / step) * step + step / 2; y < y1; y += step)
      for (let x = Math.floor(x0 / step) * step + step / 2; x < x1; x += step)
        if (probe.every(([a, b]) => inside(x + a, y + b))) out.push([+x.toFixed(3), +y.toFixed(3)])
    return out
  }
  const B = 5 // body grid
  const Hs = 5 / 1.14 // head grid, drawn at 1.14x so it matches the body on screen
  const res: Dots = {
    // A crescent down the shaded side of the shirt: the body minus itself nudged toward the light.
    body: grid(B, 1.25, [60, 360, 340, 441], (x, y) => y <= 439 && body.isPointInFill(pt(x, y)) && !body.isPointInFill(pt(x + 22, y + 4))),
    // The head's shadow on the neck.
    chin: grid(B, 1.25, [176, 246, 290, 350], (x, y) => neck.isPointInFill(pt(x, y)) && chin.isPointInFill(pt(x, y))),
    // Down the cheek, leaving room for the hair's own shadow.
    face: grid(Hs, 1.096, [146, 274, 166, 314], (x, y) =>
      face.isPointInFill(pt(x, y)) &&
      !face.isPointInFill(pt(x + 14, y - 4)) &&
      !hair.isPointInFill(pt(x - 6, y - 6)) &&
      !hairEdge.isPointInStroke(pt(x - 6, y - 6)),
    ),
    // The hair's shadow on the forehead.
    hair: grid(Hs, 1.096, [146, 274, 160, 240], (x, y) => face.isPointInFill(pt(x, y)) && hair.isPointInFill(pt(x - 6, y - 6))),
  }
  made.forEach((p) => p.remove())
  return res
}

type Spring = { x: number; y: number; vx: number; vy: number; k: number; c: number }
const spring = (k: number, c: number): Spring => ({ x: 0, y: 0, vx: 0, vy: 0, k, c })
const rand = (min: number, max: number) => min + Math.random() * (max - min)

/**
 * The illustrated portrait. It rises in, breathes, and follows the pointer on
 * springs: the eyes move first, the face follows and the head lags behind,
 * with the hair tips trailing a moment later. Left alone, it glances around and
 * blinks at random. Clicking pushes its glasses up. Swing the pointer round
 * its face too fast and it gets dizzy; click it too many times and it reels.
 */
export default function Portrait({ className }: { className?: string }) {
  const svg = useRef<SVGSVGElement>(null)
  const [pushes, setPushes] = useState(0)
  const [dots, setDots] = useState<Dots | null>(null)

  useLayoutEffect(() => {
    if (svg.current) setDots(computeDots(svg.current))
  }, [])

  useEffect(() => {
    const el = svg.current
    const area = el?.closest("section")
    if (!el || !area || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const heads = Array.from(el.querySelectorAll<SVGGElement>(".head"))
    const head = heads[0]
    const feat = el.querySelector<SVGGElement>(".feat")
    const look = el.querySelector<SVGGElement>(".look")
    const eyes = el.querySelector<SVGGElement>(".eyes")
    const stars = Array.from(el.querySelectorAll<SVGPathElement>(".star"))
    const hairMain = Array.from(el.querySelectorAll<SVGPathElement>("[data-hair='main']"))
    const hairStrands = Array.from(el.querySelectorAll<SVGPathElement>("[data-hair='strands']"))
    if (!head || !feat || !look || !eyes) return

    const target = { x: 0, y: 0 }
    const H = spring(110, 13) // head: slow, overshoots a little
    const F = spring(200, 19) // face features
    const E = spring(520, 34) // eyes: quick, no wobble
    const R = spring(42, 9.5) // hair tips: trail the head, settle with one soft overshoot
    let raf = 0
    let last = performance.now()
    let visible = true
    let lastPointer = 0
    let mood: "" | "dizzy" | "ouch" = ""
    let moodUntil = 0
    let cooldown = 0
    let dizzy = 0
    let clicks: number[] = []
    const timers: number[] = []

    const setMood = (next: "dizzy" | "ouch", ms: number) => {
      const now = performance.now()
      if (mood || now < cooldown) return
      mood = next
      moodUntil = now + ms
      el.classList.remove("flinch")
      el.classList.add(`is-${next}`)
    }
    const clearMood = () => {
      if (!mood) return
      el.classList.remove(`is-${mood}`)
      mood = ""
      cooldown = performance.now() + 1200
      dizzy = 0
      clicks = []
    }

    const step = (t: number) => {
      raf = requestAnimationFrame(step)
      const dt = Math.min(0.032, Math.max(0, (t - last) / 1000))
      last = t
      if (!visible) return
      if (mood && t > moodUntil) clearMood()
      for (const s of [H, F, E, R]) {
        // The hair follows the head, not the pointer.
        const tx = s === R ? H.x : target.x
        const ty = s === R ? H.y : target.y
        s.vx += (s.k * (tx - s.x) - s.c * s.vx) * dt
        s.vy += (s.k * (ty - s.y) - s.c * s.vy) * dt
        s.x += s.vx * dt
        s.y += s.vy * dt
      }
      // The head tips a touch further while it's moving, as if carried by its own weight.
      const ht = `translate(${(H.x * 3).toFixed(2)}px, ${(H.y * 3).toFixed(2)}px) rotate(${(H.x * 4 + H.vx * 0.45).toFixed(2)}deg)`
      for (const h of heads) h.style.transform = ht
      feat.style.transform = `translate(${(F.x * 7).toFixed(2)}px, ${(F.y * 5).toFixed(2)}px)`
      look.style.transform = `translate(${(E.x * 4.5).toFixed(2)}px, ${(E.y * 3.5).toFixed(2)}px)`

      // Hair tips: a few pixels of lag behind the head, plus a slow, small breeze.
      const breeze = Math.sin(t / 1700) * 0.9 + Math.sin(t / 830 + 1.3) * 0.35
      const dx = Math.max(-4, Math.min(4, (R.x - H.x) * 22)) + breeze
      const dy = Math.max(-2, Math.min(2, (R.y - H.y) * 8))
      const main = bend(HAIR, dx, dy)
      const strands = bend(STRANDS, dx, dy)
      for (const p of hairMain) p.setAttribute("d", main)
      for (const p of hairStrands) p.setAttribute("d", strands)

      // Stars circle the head while it reels.
      if (mood === "ouch") {
        stars.forEach((s, i) => {
          const a = t / 260 + (i * Math.PI * 2) / stars.length
          s.setAttribute("transform", `translate(${(210 + Math.cos(a) * 54).toFixed(2)} ${(72 + Math.sin(a) * 13).toFixed(2)}) rotate(${((t / 4) % 360).toFixed(1)})`)
        })
      }
    }
    raf = requestAnimationFrame(step)

    const blink = (double = false) => {
      if (mood) return
      eyes.classList.remove("blink", "blink2")
      void eyes.getBoundingClientRect()
      eyes.classList.add(double ? "blink2" : "blink")
    }
    const aim = (x: number, y: number) => {
      // People tend to blink when their gaze jumps a long way.
      if (Math.hypot(x - target.x, y - target.y) > 0.9 && Math.random() < 0.6) blink()
      target.x = x
      target.y = y
    }

    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms))
    const blinkLoop = () => {
      if (visible && !document.hidden) blink(Math.random() < 0.2)
      later(blinkLoop, rand(2400, 6200))
    }
    const idleLoop = () => {
      if (visible && !document.hidden && !mood && performance.now() - lastPointer > 2600) {
        // Mostly look back at the visitor, sometimes glance off somewhere.
        if (Math.random() < 0.4) aim(rand(-0.15, 0.15), rand(-0.1, 0.1))
        else aim(rand(-0.75, 0.75), rand(-0.45, 0.35))
      }
      later(idleLoop, rand(1600, 3800))
    }
    later(blinkLoop, 2600)
    later(idleLoop, 3200)

    // Dizziness builds while the pointer whips around near the face, and drains
    // away as soon as it slows down, so ordinary movement never triggers it.
    let prev: { x: number; y: number; t: number } | null = null
    const clamp = (v: number) => Math.max(-1, Math.min(1, v))
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return
      const now = performance.now()
      lastPointer = now
      const r = el.getBoundingClientRect()
      const cx = r.left + r.width / 2
      const cy = r.top + r.height * 0.42
      if (prev) {
        const dt = Math.max(1, now - prev.t)
        const speed = Math.hypot(e.clientX - prev.x, e.clientY - prev.y) / dt // px per ms
        const near = Math.hypot(e.clientX - cx, e.clientY - cy) < r.width * 0.75
        dizzy = Math.max(0, dizzy - dt / 900)
        if (near && speed > 1.3) dizzy += (Math.min(speed, 6) * dt) / 1000
        if (dizzy > 2.2) setMood("dizzy", 2800)
      }
      prev = { x: e.clientX, y: e.clientY, t: now }
      aim(clamp((e.clientX - cx) / (window.innerWidth * 0.4)), clamp((e.clientY - cy) / (window.innerHeight * 0.45)))
    }
    const onLeave = () => {
      lastPointer = 0
      prev = null
      aim(0, 0)
    }

    // Too many clicks in a short time and it reels; a single click just makes it flinch.
    const onClick = () => {
      const now = performance.now()
      clicks = clicks.filter((c) => now - c < 1400).concat(now)
      if (clicks.length >= 5) setMood("ouch", 2600)
      else if (!mood) {
        el.classList.remove("flinch")
        void el.getBoundingClientRect()
        el.classList.add("flinch")
      }
    }

    const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting))
    io.observe(el)
    area.addEventListener("pointermove", onMove)
    area.addEventListener("pointerleave", onLeave)
    el.addEventListener("click", onClick)
    return () => {
      cancelAnimationFrame(raf)
      timers.forEach(clearTimeout)
      io.disconnect()
      area.removeEventListener("pointermove", onMove)
      area.removeEventListener("pointerleave", onLeave)
      el.removeEventListener("click", onClick)
    }
  }, [])

  const push = pushes === 0 ? undefined : pushes % 2 ? "push-a" : "push-b"

  return (
    <svg
      ref={svg}
      className={`av ${className ?? ""}`}
      viewBox="0 30 420 410"
      role="img"
      aria-label="Illustrated portrait of Mohammad Javad: messy fringe, round glasses and a crew-neck tee"
      onClick={() => setPushes((n) => n + 1)}
    >
      <defs>
        <clipPath id="av-floor">
          <rect x="-200" y="-300" width="820" height="740" />
        </clipPath>
      </defs>
      <g clipPath="url(#av-floor)">
        <g className="drop">
          {/* The head's halo sits behind the neck, so it never covers the shadow under the chin.
              It moves with the head (same classes, same script transform). */}
          <g transform="translate(210 336) scale(1.14) translate(-210 -330)">
            <g className="breathe">
              <g className="hello">
                <g className="head">
                  <g className="react">
                    <path className="halo-ln" d={EAR_L} />
                    <path className="halo-ln" d={EAR_R} />
                    <path className="halo-ln" d={FACE} />
                    <path className="halo-ln" data-hair="main" d={HAIR} />
                  </g>
                </g>
              </g>
            </g>
          </g>
          <g className="shoulders">
            {/* Paper-coloured halo, so the background slashes stop short of the figure */}
            <path className="halo-ln" d={BODY} />
            <path className="halo-ln" d={NECK} />
            <path className="f-fill" d={BODY} />
            <g>{dots?.body.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={1.25} className="av-dot" />)}</g>
            <path className="ln nf" d="M184 344 C164 352 138 360 112 372 C84 386 70 408 66 440 M236 344 C256 352 282 360 308 372 C336 386 350 408 354 440" />
            <path className="ln nf" style={{ strokeWidth: 2.5 }} d="M114 414 C112 424 112 432 112 440 M306 414 C308 424 308 432 308 440" />
            <path className="f-face" d={NECK} />
            {/* The head's shadow, cast onto the neck. It sits behind the head, so it meets the jaw as one shape. */}
            <g>{dots?.chin.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={1.25} className="av-dot" />)}</g>
            <path className="ln nf" d="M184 294 L182 345 M236 294 L238 345" />
            <path className="ln nf" d="M166 344 Q210 380 254 344" />
            <path className="ln nf" style={{ strokeWidth: 2.5 }} d="M177 345 Q210 370 243 345" />
          </g>
          <g transform="translate(210 336) scale(1.14) translate(-210 -330)">
            <g className="breathe">
              <g className="hello">
                <g className="head">
                  <g className="react">
                    <path className="ln f-face" d={EAR_L} />
                    <path className="ln f-face" d={EAR_R} />
                    <path className="ln nf" style={{ strokeWidth: 2.5 }} d="M146 236 q-8 4 -2 12 q6 3 4 -5 M274 236 q8 4 2 12 q-6 3 -4 -5" />
                    <path className="f-face" d={FACE} />
                    <path className="queasy" d={FACE} />
                    <g>{dots?.face.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={1.096} className="av-dot" />)}</g>
                    <path className="ln nf" d={FACE} />
                    <g className="feat">
                      <path className="ln nf" style={{ strokeWidth: 3 }} d="M207 234 L201 262 Q210 270 222 265" />
                      <path className="ln nf mouth" style={{ strokeWidth: 3.2 }} d="M190 279 Q210 291 230 279" />
                      <path className="ln nf" style={{ strokeWidth: 2.5, opacity: 0.55 }} d="M203 296 L217 296" />
                      <path className="brow" d="M162 196 Q178 187 197 193" fill="none" stroke="var(--s-line)" strokeWidth="7" strokeLinecap="round" />
                      <path className="brow" d="M223 193 Q242 187 258 196" fill="none" stroke="var(--s-line)" strokeWidth="7" strokeLinecap="round" />

                      {/* Dizzy: spiral eyes, a queasy wavy mouth and a bead of sweat */}
                      <g className="dz">
                        <path className="ln nf spin" style={{ strokeWidth: 2.6 }} d={spiral(180, 226)} />
                        <path className="ln nf spin" style={{ strokeWidth: 2.6 }} d={spiral(240, 226)} />
                        <path className="ln nf" style={{ strokeWidth: 3.2 }} d="M188 283 q5.5 -6 11 0 t11 0 t11 0 t11 0" />
                        <path className="ln sweat" style={{ strokeWidth: 2.5 }} d="M273 170 C267 181 264 188 268 193 C272 197 279 194 278 187 C277 182 275 177 273 170 Z" />
                      </g>
                      {/* Ouch: eyes squeezed shut and a wobbly grimace */}
                      <g className="oh">
                        <path className="ln nf" style={{ strokeWidth: 4.2 }} d="M171 217 L188 226 L171 235 M249 217 L232 226 L249 235" />
                        <path className="ln nf" style={{ strokeWidth: 3.2 }} d="M192 287 Q197 280 203 286 Q210 292 217 286 Q223 280 228 287" />
                      </g>

                      <g className="glasses">
                        <g key={`tint-${pushes}`} className={push}>
                          <ellipse cx="185" cy="229" rx="24" ry="21" className="f-fill tint" />
                          <ellipse cx="245" cy="229" rx="24" ry="21" className="f-fill tint" />
                        </g>
                      </g>
                      <g className="look">
                        <g className="wake">
                          <g className="eyes">
                            <circle cx="180" cy="226" r="6" className="f-line" />
                            <circle cx="240" cy="226" r="6" className="f-line" />
                          </g>
                        </g>
                      </g>
                      <g className="glasses">
                        <g key={pushes} className={push}>
                          <ellipse cx="180" cy="226" rx="24" ry="21" className="ln nf" style={{ strokeWidth: 5 }} />
                          <ellipse cx="240" cy="226" rx="24" ry="21" className="ln nf" style={{ strokeWidth: 5 }} />
                          <path className="ln nf" style={{ strokeWidth: 5 }} d="M204 222 Q210 216 216 222 M156 220 L150 218 M264 220 L270 218" />
                        </g>
                      </g>
                    </g>
                    <g className="hair">
                      {/* The hair casts its dotted shadow down onto the forehead */}
                      <g>{dots?.hair.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={1.096} className="av-dot" />)}</g>
                      <path className="f-fill" data-hair="main" d={HAIR} />
                      <path className="ln nf" data-hair="main" d={HAIR} />
                      <path className="ln nf" data-hair="strands" style={{ strokeWidth: 2.5 }} d={STRANDS} />
                    </g>
                    <g className="oh">
                      {[0, 1, 2].map((i) => (
                        <path key={i} className="star" d={star(9)} transform="translate(210 80)" />
                      ))}
                    </g>
                  </g>
                </g>
              </g>
            </g>
          </g>
        </g>
      </g>
    </svg>
  )
}
