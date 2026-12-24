'use client'

import React, { useState } from 'react'

type Day = { date: string; visitors: number; views: number }

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)

const day = (iso: string, style: 'short' | 'long' = 'short') =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', style === 'long' ? { weekday: 'short', day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short' })

/**
 * Visitors per day as thin bars. The line above the chart shows the 28-day totals, and the
 * hovered or focused day's numbers instead while you point at a bar.
 */
export function TrafficChart({ days, visitors, views }: { days: Day[]; visitors: number; views: number }) {
  const [active, setActive] = useState<number | null>(null)
  const max = Math.max(1, ...days.map((d) => d.visitors))
  // A round top for the axis: 1, 2, 5, 10, 20, 50...
  const step = 10 ** Math.floor(Math.log10(max))
  const top = [1, 2, 5, 10].map((m) => m * step).find((v) => v >= max) ?? max
  const W = 560
  const H = 150
  const slot = W / days.length
  const bar = Math.max(4, slot - 2) // 2px surface gap between bars
  const shown = active === null ? null : days[active]
  const fmt = (n: number) => n.toLocaleString('en-US')

  return (
    <div className="mjn-chart">
      <p className="mjn-traffic__lead" aria-live="polite">
        {shown ? (
          <>
            {day(shown.date, 'long')}: <strong>{fmt(shown.visitors)}</strong> {plural(shown.visitors, 'visitor', 'visitors')}, <strong>{fmt(shown.views)}</strong> {plural(shown.views, 'page view', 'page views')}
          </>
        ) : (
          <>
            <strong>{fmt(visitors)}</strong> {plural(visitors, 'visitor', 'visitors')}, <strong>{fmt(views)}</strong> {plural(views, 'page view', 'page views')}
          </>
        )}
      </p>
      <div className="mjn-chart__plot" onMouseLeave={() => setActive(null)}>
        <span className="mjn-chart__axis mjn-chart__axis--top" aria-hidden>{top}</span>
        <span className="mjn-chart__axis mjn-chart__axis--zero" aria-hidden>0</span>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="Visitors per day for the last 28 days. The table below has the numbers.">
          <line x1="0" x2={W} y1={0.5} y2={0.5} className="mjn-chart__grid" />
          <line x1="0" x2={W} y1={H - 0.5} y2={H - 0.5} className="mjn-chart__base" />
          {days.map((d, i) => {
            const h = d.visitors ? Math.max(3, (d.visitors / top) * (H - 4)) : 0
            const x = i * slot + (slot - bar) / 2
            return (
              <g key={d.date}>
                {h > 0 && <path className="mjn-chart__bar" data-active={active === i || undefined} d={roundedTop(x, H - h, bar, h, Math.min(4, bar / 2, h))} />}
                {/* The hit area is the whole column, taller and wider than the bar. */}
                <rect
                  x={i * slot}
                  y={0}
                  width={slot}
                  height={H}
                  fill="transparent"
                  tabIndex={0}
                  aria-label={`${day(d.date, 'long')}: ${d.visitors} ${plural(d.visitors, 'visitor', 'visitors')}, ${d.views} ${plural(d.views, 'page view', 'page views')}`}
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                />
              </g>
            )
          })}
        </svg>
      </div>
      <div className="mjn-chart__dates" aria-hidden>
        <span>{day(days[0]!.date)}</span>
        <span>{day(days[Math.floor(days.length / 2)]!.date)}</span>
        <span>Today</span>
      </div>
      <table className="mjn-sr">
        <caption>Visitors and page views per day</caption>
        <thead><tr><th>Day</th><th>Visitors</th><th>Page views</th></tr></thead>
        <tbody>{days.map((d) => <tr key={d.date}><td>{day(d.date, 'long')}</td><td>{d.visitors}</td><td>{d.views}</td></tr>)}</tbody>
      </table>
    </div>
  )
}

/** A bar with rounded top corners and a square foot on the baseline. */
function roundedTop(x: number, y: number, w: number, h: number, r: number) {
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`
}
