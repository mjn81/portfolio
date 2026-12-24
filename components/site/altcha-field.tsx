"use client"

import { useCallback, useEffect, useRef, useState } from "react"

/**
 * The spam check of the contact form (docs/design/Altcha.dc.html). The visitor presses it, the
 * browser solves a small ALTCHA puzzle, and the signed solution is handed to the form.
 * To get a fresh one (after sending, or after a refused send) change the component's `key`.
 */
type State = "idle" | "checking" | "done" | "error"

const COPY: Record<State, [title: string, sub: string]> = {
  idle: ["I'm not a robot", "Press to check, takes a second"],
  checking: ["Checking…", "Your browser is solving a small puzzle"],
  done: ["You're good to send", "Checked, no cookies used"],
  error: ["Couldn't check", "Check your connection and press to try again"],
}

/** The server accepts a solution for 10 minutes; drop it a little earlier. */
const LIFETIME_MS = 9 * 60_000

export function AltchaField({ onChange, done }: { onChange: (solution: string | null) => void; done?: [title: string, sub: string] }) {
  const [state, setState] = useState<State>("idle")
  const abort = useRef<AbortController | null>(null)
  const expiry = useRef<ReturnType<typeof setTimeout>>(undefined)
  const notify = useRef(onChange)
  notify.current = onChange

  useEffect(
    () => () => {
      abort.current?.abort()
      clearTimeout(expiry.current)
    },
    [],
  )

  const check = useCallback(async () => {
    if (state === "checking" || state === "done") return
    setState("checking")
    const controller = new AbortController()
    abort.current = controller
    try {
      const [{ solveChallenge }, { deriveKey }, res] = await Promise.all([
        import("altcha-lib"),
        import("altcha-lib/algorithms/web/pbkdf2"),
        fetch("/api/altcha", { cache: "no-store", signal: controller.signal }),
      ])
      if (!res.ok) throw new Error("no challenge")
      const challenge = await res.json()
      const solution = await solveChallenge({ challenge, deriveKey, controller, timeout: 30_000 })
      if (controller.signal.aborted) return
      if (!solution) throw new Error("not solved")
      notify.current(btoa(JSON.stringify({ challenge, solution })))
      setState("done")
      expiry.current = setTimeout(() => {
        notify.current(null)
        setState("idle")
      }, LIFETIME_MS)
    } catch {
      if (!controller.signal.aborted) setState("error")
    }
  }, [state])

  const [title, sub] = state === "done" && done ? done : COPY[state]

  return (
    <button
      type="button"
      className="seal"
      data-state={state}
      onClick={check}
      aria-disabled={state === "checking" || state === "done"}
    >
      <span className="seal-box" aria-hidden>
        {state === "idle" && (
          <svg width="18" height="18" viewBox="0 0 24 24">
            <path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          </svg>
        )}
        {state === "checking" && (
          <svg className="seal-spin" width="18" height="18" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="8" fill="none" stroke="var(--s-rule)" strokeWidth="3" />
            <path d="M12 4a8 8 0 0 1 8 8" fill="none" stroke="var(--s-line)" strokeWidth="3" strokeLinecap="round" />
          </svg>
        )}
        {state === "done" && (
          <svg className="seal-pop" width="18" height="18" viewBox="0 0 24 24">
            <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
        {state === "error" && (
          <svg width="18" height="18" viewBox="0 0 24 24">
            <path d="M12 7v6M12 17h.01" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          </svg>
        )}
      </span>
      <span className="seal-text" aria-live="polite">
        <span className="seal-title">{title}</span>
        <span className="seal-sub">{sub}</span>
      </span>
      <span className="seal-brand">ALTCHA</span>
    </button>
  )
}
