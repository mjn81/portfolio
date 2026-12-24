"use client"

import { useState, type FormEvent } from "react"

import { AltchaField } from "./altcha-field"

const TOPICS = ["A job or role", "A project", "Just saying hi"]

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "sent" } | { kind: "error"; message: string }

export default function ContactForm() {
  const [status, setStatus] = useState<Status>({ kind: "idle" })
  const [solution, setSolution] = useState<string | null>(null)
  // A solution works once: bumping this mounts a fresh spam check.
  const [round, setRound] = useState(0)
  const newCheck = () => {
    setSolution(null)
    setRound((n) => n + 1)
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!solution) return
    const form = e.currentTarget
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>
    setStatus({ kind: "sending" })
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, altcha: solution, subject: `${data.topic || "Website message"}, from ${data.name}` }),
      })
      const result = await res.json().catch(() => ({}))
      if (!res.ok) {
        const details = result?.details
          ? Object.entries(result.details)
              .filter(([key]) => key !== "_errors")
              .map(([key, v]: [string, any]) => `${key}: ${v?._errors?.join(", ")}`)
              .join("; ")
          : null
        throw new Error(details || result?.error || "The message didn't send. Try again, or email me directly.")
      }
      form.reset()
      newCheck()
      setStatus({ kind: "sent" })
    } catch (err) {
      newCheck()
      setStatus({ kind: "error", message: err instanceof Error ? err.message : "The message didn't send." })
    }
  }

  if (status.kind === "sent") {
    return (
      <div className="py-8 text-center" role="status">
        <svg viewBox="0 0 64 64" width="72" height="72" aria-hidden className="mx-auto">
          <circle cx="32" cy="32" r="26" style={{ fill: "var(--s-fill)", stroke: "var(--s-line)", strokeWidth: 3.5 }} />
          <path className="draw-ok" d="M20 33 l8 8 l16 -18" fill="none" style={{ stroke: "var(--s-line)", strokeWidth: 4, strokeLinecap: "round", strokeLinejoin: "round" }} />
        </svg>
        <p className="slab mt-4 text-[32px] font-bold">
          Message sent<span className="dot">.</span>
        </p>
        <p className="mt-2 text-lg text-[var(--s-muted)]">I&apos;ll reply to the email you gave.</p>
        <button type="button" className="pbtn mt-8" onClick={() => setStatus({ kind: "idle" })}>
          Send another
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit}>
      <p className="slab text-[30px] font-bold">
        Write to me<span className="dot">.</span>
      </p>
      <fieldset className="mt-6">
        <legend className="fl">What&apos;s it about?</legend>
        <div className="chips mt-1">
          {TOPICS.map((t, i) => (
            <label key={t} className="chip">
              <input type="radio" name="topic" value={t} defaultChecked={i === 0} />
              <span>{t}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label>
          <span className="fl">Your name</span>
          <input name="name" required maxLength={255} autoComplete="name" className="field" />
        </label>
        <label>
          <span className="fl">Your email</span>
          <input name="email" type="email" required maxLength={255} autoComplete="email" className="field" />
        </label>
      </div>
      <label className="mt-4 block">
        <span className="fl">Message</span>
        <textarea name="message" required rows={6} maxLength={5000} className="field resize-y" />
      </label>
      {/* Honeypot: off screen and out of the tab order. Only bots fill it in. */}
      <div className="hp" aria-hidden>
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-4">
        <AltchaField key={round} onChange={setSolution} />
        <button type="submit" className="pbtn contact-send" disabled={!solution || status.kind === "sending"}>
          {status.kind === "sending" ? "Sending…" : "Send message"}
          <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden>
            <path d="M4 12 20 4l-6 16-3-7z" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinejoin="round" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      <p aria-live="polite" className="mt-3 text-sm font-medium text-[var(--s-line)]">
        {status.kind === "error" && status.message}
      </p>
    </form>
  )
}
