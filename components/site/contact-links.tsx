"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { PROFILE } from "@/data/profile"

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" } as const

const ICONS: Record<string, ReactNode> = {
  mail: (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
      <rect x="3" y="5" width="18" height="14" rx="3" style={stroke} />
      <path d="m4 7 8 6 8-6" style={stroke} />
    </svg>
  ),
  github: (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden fill="currentColor">
      <path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.4-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.6 2.4 1.1 3 .9.1-.7.4-1.1.6-1.4-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.7 1a9.4 9.4 0 0 1 5 0c1.9-1.3 2.7-1 2.7-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.3 4.7-4.6 5 .4.3.7.9.7 1.9V21c0 .3.2.6.7.5A10 10 0 0 0 12 2Z" />
    </svg>
  ),
  linkedin: (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden fill="currentColor">
      <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.2c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.7V21h-4z" />
    </svg>
  ),
  cv: (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" style={stroke} />
      <path d="M14 3v5h5M12 11v6M9.5 14.5 12 17l2.5-2.5" style={stroke} />
    </svg>
  ),
}

const ARROWS = {
  copy: (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
      <rect x="8" y="8" width="12" height="12" rx="3" style={stroke} />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" style={stroke} />
    </svg>
  ),
  check: (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
      <path d="m5 12.5 4.5 4.5L19 7.5" style={stroke} />
    </svg>
  ),
  out: (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
      <path d="M8 16 16 8M9 8h7v7" style={stroke} />
    </svg>
  ),
  down: (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
      <path d="M12 5v13M6.5 12.5 12 18l5.5-5.5" style={stroke} />
    </svg>
  ),
}

function Body({ icon, label, detail, end }: { icon: ReactNode; label: string; detail: ReactNode; end: ReactNode }) {
  return (
    <>
      <span className="lc-ic">{icon}</span>
      <span className="lc-tx">
        <span className="lc-label">{label}</span>
        <span className="lc-detail">{detail}</span>
      </span>
      <span className="lc-end">{end}</span>
    </>
  )
}

/** The contact page's ways to reach me, as raised cards with an icon each. */
export default function ContactLinks({ resumeUrl }: { resumeUrl?: string }) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(PROFILE.email)
      setCopied(true)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 2000)
    } catch {
      window.location.href = `mailto:${PROFILE.email}`
    }
  }

  return (
    <div className="mt-11 flex max-w-[440px] flex-col gap-[18px]">
      <button type="button" className="pbtn lcard" onClick={copyEmail} aria-label={`Copy my email address, ${PROFILE.email}`}>
        <Body
          icon={ICONS.mail}
          label="Email"
          detail={
            <span className="lc-swap" data-on={copied ? "" : undefined}>
              <span>{PROFILE.email}</span>
              <span aria-hidden={!copied}>Copied to clipboard</span>
            </span>
          }
          end={copied ? ARROWS.check : ARROWS.copy}
        />
        <span className="sr-only" aria-live="polite">{copied ? "Email address copied" : ""}</span>
      </button>
      <a href={PROFILE.github} target="_blank" rel="noopener noreferrer" className="pbtn lcard">
        <Body icon={ICONS.github} label="GitHub" detail="github.com/mjn81" end={ARROWS.out} />
      </a>
      <a href={PROFILE.linkedin} target="_blank" rel="noopener noreferrer" className="pbtn lcard">
        <Body icon={ICONS.linkedin} label="LinkedIn" detail={PROFILE.name} end={ARROWS.out} />
      </a>
      {resumeUrl ? (
        <a href={resumeUrl} target="_blank" rel="noopener noreferrer" className="pbtn lcard">
          <Body icon={ICONS.cv} label="Download my CV" detail="PDF" end={ARROWS.down} />
        </a>
      ) : null}
    </div>
  )
}
