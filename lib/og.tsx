import { ImageResponse } from "next/og"

/** Share images (Open Graph and X cards) drawn in the site's own style. */

export const OG_SIZE = { width: 1200, height: 630 }

type Colours = { paper: string; ink: string; muted: string; line: string; fill: string; dot: string }

// Day colours from app/palettes.css.
const PALETTES: Record<string, Colours> = {
  home: { paper: "#f3f8fc", ink: "#0f1b5c", muted: "#45507e", line: "#6d28d9", fill: "#a9dbea", dot: "#3fa9bd" },
  about: { paper: "#f2f9f3", ink: "#102a1c", muted: "#46604f", line: "#2f7d4f", fill: "#c6e8cf", dot: "#2f7d4f" },
  writing: { paper: "#fdf4f6", ink: "#3a1023", muted: "#6e4757", line: "#c0396b", fill: "#f7cfdb", dot: "#c0396b" },
  contact: { paper: "#fff8ee", ink: "#3a2208", muted: "#6e5536", line: "#c46a12", fill: "#f8dcb4", dot: "#c46a12" },
}

async function bitter(weight: 400 | 700, text: string): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch(
      `https://fonts.googleapis.com/css2?family=Bitter:wght@${weight}&text=${encodeURIComponent(text)}`,
      { cache: "force-cache" },
    ).then((r) => r.text())
    const url = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1]
    return url ? await fetch(url, { cache: "force-cache" }).then((r) => r.arrayBuffer()) : null
  } catch {
    return null
  }
}

export async function shareImage({ palette, kicker, title, line }: { palette: string; kicker: string; title: string; line: string }) {
  const c = PALETTES[palette] ?? PALETTES.home
  const words = title.split(" ")
  const all = `${kicker}${title}.${line}Mohammad Javad Najafimnajafi.com`
  const [bold, regular] = await Promise.all([bitter(700, all), bitter(400, all)])
  const fonts = [
    ...(bold ? [{ name: "Bitter", data: bold, weight: 700 as const, style: "normal" as const }] : []),
    ...(regular ? [{ name: "Bitter", data: regular, weight: 400 as const, style: "normal" as const }] : []),
  ]

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#ffffff", padding: 22, fontFamily: "Bitter" }}>
        <div style={{ position: "relative", display: "flex", flexDirection: "column", width: "100%", height: "100%", background: c.paper, padding: "56px 72px", color: c.ink }}>
          {/* Slashes, like the hero, behind the right side */}
          <div
            style={{
              position: "absolute",
              right: 56,
              top: 150,
              width: 430,
              height: 300,
              backgroundImage: `repeating-linear-gradient(-45deg, ${c.fill} 0px, ${c.fill} 6px, transparent 6px, transparent 18px)`,
            }}
          />
          {/* Dotted shadow and the card in front of it */}
          <div style={{ position: "absolute", right: 116, top: 240, width: 253, height: 253, display: "flex", flexWrap: "wrap" }}>
            {Array.from({ length: 23 * 23 }, (_, i) => (
              <div key={i} style={{ width: 11, height: 11, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <div style={{ width: 5, height: 5, borderRadius: 5, background: c.line, opacity: 0.55 }} />
              </div>
            ))}
          </div>
          <div style={{ position: "absolute", right: 140, top: 216, width: 250, height: 250, display: "flex", alignItems: "center", justifyContent: "center", background: "#ffffff", border: `4px solid ${c.line}` }}>
            <svg width="150" height="150" viewBox="0 0 32 32">
              <path d="M6 25V7L16 17L26 7V25" fill="none" stroke={c.ink} strokeWidth="2.4" strokeLinejoin="round" />
              <circle cx="6" cy="25" r="2.8" fill={c.ink} />
              <circle cx="6" cy="7" r="2.8" fill={c.ink} />
              <circle cx="16" cy="17" r="2.8" fill={c.ink} />
              <circle cx="26" cy="7" r="2.8" fill={c.ink} />
              <circle cx="26" cy="25" r="2.8" fill={c.line} />
            </svg>
          </div>

          <div style={{ display: "flex", fontSize: 24, letterSpacing: 6, textTransform: "uppercase", color: c.muted }}>{kicker}</div>
          <div style={{ display: "flex", flexWrap: "wrap", maxWidth: 620, marginTop: 30, fontSize: title.length > 26 ? 62 : 78, fontWeight: 700, lineHeight: 1.1 }}>
            {words.map((w, i) => (
              <div key={i} style={{ display: "flex", marginRight: i < words.length - 1 ? "0.25em" : 0 }}>
                {w}
                {i === words.length - 1 ? <span style={{ color: c.dot }}>.</span> : null}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", maxWidth: 560, marginTop: 26, fontSize: 28, lineHeight: 1.45, color: c.muted }}>{line}</div>
          <div style={{ position: "absolute", left: 72, bottom: 48, display: "flex", alignItems: "center", fontSize: 24, color: c.ink }}>
            <div style={{ width: 44, height: 4, background: c.line, marginRight: 18 }} />
            mnajafi.com
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: fonts.length ? fonts : undefined },
  )
}
