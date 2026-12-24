import { lookup } from 'node:dns/promises'
import { BlockList, isIP } from 'node:net'

/** Fetching pages that come from feeds: public http(s) only, with a time and size limit. */
const MAX_BYTES = 6 * 1024 * 1024

const privateNets = new BlockList()
for (const [net, prefix] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.168.0.0', 16]] as const) {
  privateNets.addSubnet(net, prefix)
}
for (const [net, prefix] of [['::1', 128], ['::', 128], ['fc00::', 7], ['fe80::', 10]] as const) privateNets.addSubnet(net, prefix, 'ipv6')

async function assertPublic(url: URL) {
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('Only http and https links are read.')
  const host = url.hostname.replace(/^\[|\]$/g, '')
  const addresses = isIP(host) ? [{ address: host, family: isIP(host) }] : await lookup(host, { all: true })
  // 198.18/15 is left open on purpose: some VPNs resolve every public name into it.
  if (addresses.some((a) => privateNets.check(a.address, a.family === 6 ? 'ipv6' : 'ipv4'))) throw new Error(`Refusing a private address: ${host}`)
}

export async function fetchText(input: string): Promise<{ text: string; url: string }> {
  let url = new URL(input)
  for (let hop = 0; hop < 6; hop++) {
    await assertPublic(url)
    const res = await fetch(url, {
      redirect: 'manual',
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; FeedReader/1.0)',
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/html;q=0.9, */*;q=0.5',
      },
      signal: AbortSignal.timeout(30_000),
    })
    const location = res.headers.get('location')
    if (res.status >= 300 && res.status < 400 && location) {
      url = new URL(location, url)
      continue
    }
    if (!res.ok) throw new Error(`HTTP ${res.status} from ${url.hostname}`)
    const chunks: Uint8Array[] = []
    let size = 0
    for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
      size += chunk.length
      if (size > MAX_BYTES) throw new Error(`Too large: ${url.hostname}`)
      chunks.push(chunk)
    }
    return { text: Buffer.concat(chunks).toString('utf8'), url: url.href }
  }
  throw new Error('Too many redirects.')
}
