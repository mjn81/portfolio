import React from 'react'
import { getTraffic } from '../../analytics'
import { TrafficChart } from './TrafficChart'

const GA_URL = 'https://analytics.google.com/analytics/web/'
const fmt = (n: number) => n.toLocaleString('en-US')

/** "+12% on the week before", or nothing when there is no earlier week to compare with. */
export function change(now: number, before: number) {
  if (!before) return now ? 'New this week' : 'No visits yet'
  const pct = Math.round(((now - before) / before) * 100)
  if (pct === 0) return 'Same as the week before'
  return `${pct > 0 ? '+' : '−'}${Math.abs(pct)}% on the week before`
}

/** The top of the dashboard's "Visitors" tile, or a link when Analytics is not connected. */
export async function VisitorsStat() {
  const t = await getTraffic()
  if (!t.ok) {
    return (
      <a className="mjn-stat mjn-stat--link" href={GA_URL} target="_blank" rel="noopener">
        <p>Visitors</p>
        <p>Google Analytics</p>
      </a>
    )
  }
  return (
    <a className="mjn-stat mjn-stat--traffic" href={GA_URL} target="_blank" rel="noopener" title="Open Google Analytics">
      <p>Visitors, 7 days</p>
      <p>{fmt(t.data.visitors7)}</p>
      <span className="mjn-stat__note">{change(t.data.visitors7, t.data.visitorsPrev7)}</span>
    </a>
  )
}

/** Traffic for the last 28 days: daily visitors, top pages, where people came from, countries. */
export async function Traffic() {
  const t = await getTraffic()
  if (!t.ok) {
    return (
      <section aria-labelledby="mjn-traffic" className="mjn-traffic">
        <div className="mjn-sectionhead">
          <h2 id="mjn-traffic">Traffic</h2>
        </div>
        <p className="mjn-empty">
          {t.reason === 'not-set-up'
            ? 'Google Analytics is not connected on this server yet.'
            : 'Google Analytics did not answer just now. This tries again in a minute.'}
        </p>
      </section>
    )
  }
  const { days, pages, sources, countries } = t.data
  return (
    <section aria-labelledby="mjn-traffic" className="mjn-traffic">
      <div className="mjn-sectionhead">
        <h2 id="mjn-traffic">Traffic, last 28 days</h2>
        <a href={GA_URL} target="_blank" rel="noopener">Open Google Analytics</a>
      </div>
      <div className="mjn-traffic__card">
        <TrafficChart days={days} visitors={t.data.visitors28} views={t.data.views28} />
        <div className="mjn-traffic__lists">
          <Ranked title="Top pages" unit="views" rows={pages.map((p) => ({ label: p.path, value: p.views }))} />
          <Ranked title="Where visitors came from" unit="visits" rows={sources.map((s) => ({ label: s.name, value: s.sessions }))} />
          <Ranked title="Countries" unit="visitors" rows={countries.map((c) => ({ label: c.name, value: c.visitors }))} />
        </div>
        <p className="mjn-muted mjn-traffic__foot">Counts visitors who allowed analytics on the site. Updated every 10 minutes.</p>
      </div>
    </section>
  )
}

function Ranked({ title, unit, rows }: { title: string; unit: string; rows: { label: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <div className="mjn-ranked">
      <h3>{title}</h3>
      {rows.length ? (
        <ol>
          {rows.map((r) => (
            <li key={r.label}>
              <span className="mjn-ranked__label" title={r.label}>{r.label}</span>
              <span className="mjn-ranked__value">
                {fmt(r.value)} <span className="mjn-sr">{unit}</span>
              </span>
              <span className="mjn-ranked__bar" aria-hidden style={{ width: `${(r.value / max) * 100}%` }} />
            </li>
          ))}
        </ol>
      ) : (
        <p className="mjn-muted">Nothing yet.</p>
      )}
    </div>
  )
}
