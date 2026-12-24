import 'server-only'
import type { BetaAnalyticsDataClient } from '@google-analytics/data'

/**
 * Visitor numbers for the admin dashboard, from Google Analytics (GA4 Data API).
 * Needs GA4_PROPERTY_ID and GOOGLE_SERVICE_ACCOUNT_CREDENTIALS_JSON (a service account with
 * Viewer access to the property). Results are kept for 10 minutes; if Analytics is not set up
 * or fails, the dashboard shows a short note instead.
 */
export type Traffic = {
  visitors7: number
  visitorsPrev7: number
  views7: number
  viewsPrev7: number
  visitors28: number
  views28: number
  days: { date: string; visitors: number; views: number }[]
  pages: { path: string; views: number }[]
  sources: { name: string; sessions: number }[]
  countries: { name: string; visitors: number }[]
}

export type TrafficResult = { ok: true; data: Traffic; at: number } | { ok: false; reason: 'not-set-up' | 'failed' }

const TTL_MS = 10 * 60_000
const g = globalThis as unknown as { __traffic?: { at: number; result: TrafficResult }; __gaClient?: BetaAnalyticsDataClient }

async function client(): Promise<BetaAnalyticsDataClient | null> {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_CREDENTIALS_JSON
  if (!raw || !process.env.GA4_PROPERTY_ID) return null
  if (!g.__gaClient) {
    const { BetaAnalyticsDataClient } = await import('@google-analytics/data')
    g.__gaClient = new BetaAnalyticsDataClient({ credentials: parseKey(raw) })
  }
  return g.__gaClient
}

/** The service account key as stored in an env file: plain JSON, or JSON with its quotes escaped. */
function parseKey(raw: string) {
  const text = raw.trim().replace(/^'(.*)'$/s, '$1')
  let key: { client_email?: string; private_key?: string } | undefined
  // Env loaders may turn the key's "\\n" into real line breaks, or keep its quotes escaped.
  const tries = [text, text.replace(/\r?\n/g, '\\n'), text.replace(/\\"/g, '"')]
  let last: unknown
  for (const t of tries) {
    try {
      key = JSON.parse(t)
      break
    } catch (err) {
      last = err
    }
  }
  if (!key) throw last
  if (!key.client_email || !key.private_key) throw new Error('the key has no client_email or private_key')
  return { ...key, private_key: key.private_key.replace(/\\n/g, '\n') }
}

const num = (v: string | null | undefined) => Number(v || 0)
type Row = { dimensionValues?: { value?: string | null }[] | null; metricValues?: { value?: string | null }[] | null }
const rowsOf = (r: { rows?: Row[] | null } | undefined) => r?.rows ?? []

/** GA reports "(direct)", "(not set)" and the like; give them plain names. */
function sourceName(s: string) {
  if (s === '(direct)') return 'Direct or typed in'
  if (s === '(not set)') return 'Unknown'
  return s
}

export async function getTraffic(): Promise<TrafficResult> {
  if (g.__traffic && Date.now() - g.__traffic.at < TTL_MS) return g.__traffic.result
  const ga = await client().catch((err) => {
    console.error('Google Analytics key could not be read:', err instanceof Error ? err.message.slice(0, 120) : 'unknown error')
    return null
  })
  if (!ga) return { ok: false, reason: 'not-set-up' }

  let result: TrafficResult
  try {
    const property = `properties/${process.env.GA4_PROPERTY_ID}`
    const last28 = { startDate: '27daysAgo', endDate: 'today' }
    const [res] = await ga.batchRunReports({
      property,
      requests: [
        {
          dateRanges: [
            { startDate: '6daysAgo', endDate: 'today', name: 'now' },
            { startDate: '13daysAgo', endDate: '7daysAgo', name: 'before' },
            { ...last28, name: 'last28' },
          ],
          metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }],
        },
        { dateRanges: [last28], dimensions: [{ name: 'date' }], metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }], orderBys: [{ dimension: { dimensionName: 'date' } }] },
        { dateRanges: [last28], dimensions: [{ name: 'pagePath' }], metrics: [{ name: 'screenPageViews' }], orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }], limit: 6 },
        { dateRanges: [last28], dimensions: [{ name: 'sessionSource' }], metrics: [{ name: 'sessions' }], orderBys: [{ metric: { metricName: 'sessions' }, desc: true }], limit: 5 },
        { dateRanges: [last28], dimensions: [{ name: 'country' }], metrics: [{ name: 'activeUsers' }], orderBys: [{ metric: { metricName: 'activeUsers' }, desc: true }], limit: 5 },
      ],
    })
    const [totals, daily, pages, sources, countries] = res.reports ?? []

    // With two date ranges GA adds a dateRange dimension to each row.
    const range = (name: string) => rowsOf(totals).find((r) => r.dimensionValues?.[0]?.value === name)?.metricValues
    const now = range('now')
    const before = range('before')
    const month = range('last28')

    // Fill days with no visits, so the chart always has 28 bars.
    const byDate = new Map(rowsOf(daily).map((r) => [r.dimensionValues?.[0]?.value ?? '', r.metricValues]))
    const days: Traffic['days'] = []
    for (let i = 27; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86_400_000)
      const key = d.toISOString().slice(0, 10).replace(/-/g, '')
      const m = byDate.get(key)
      days.push({ date: d.toISOString().slice(0, 10), visitors: num(m?.[0]?.value), views: num(m?.[1]?.value) })
    }

    result = {
      ok: true,
      at: Date.now(),
      data: {
        visitors7: num(now?.[0]?.value),
        visitorsPrev7: num(before?.[0]?.value),
        views7: num(now?.[1]?.value),
        viewsPrev7: num(before?.[1]?.value),
        // Unique visitors over the whole period; adding up the days would count returning visitors twice.
        visitors28: num(month?.[0]?.value),
        views28: num(month?.[1]?.value),
        days,
        pages: rowsOf(pages).map((r) => ({ path: r.dimensionValues?.[0]?.value || '/', views: num(r.metricValues?.[0]?.value) })),
        sources: rowsOf(sources).map((r) => ({ name: sourceName(r.dimensionValues?.[0]?.value || ''), sessions: num(r.metricValues?.[0]?.value) })),
        countries: rowsOf(countries).map((r) => ({ name: r.dimensionValues?.[0]?.value || 'Unknown', visitors: num(r.metricValues?.[0]?.value) })),
      },
    }
  } catch (err) {
    // The error can be long and include request details; keep the log to its message.
    console.error('Google Analytics report failed:', err instanceof Error ? err.message.slice(0, 300) : err)
    result = { ok: false, reason: 'failed' }
  }
  // A failure is retried after a minute rather than kept for ten.
  g.__traffic = { at: result.ok ? Date.now() : Date.now() - TTL_MS + 60_000, result }
  return result
}
