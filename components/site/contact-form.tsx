"use client"

import { useState, type FormEvent } from "react"

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "sent" } | { kind: "error"; message: string }

const field =
  "w-full rounded-md border bg-surface px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-foreground"

export default function ContactForm() {
  const [status, setStatus] = useState<Status>({ kind: "idle" })

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>
    setStatus({ kind: "sending" })
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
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
      setStatus({ kind: "sent" })
    } catch (err) {
      setStatus({ kind: "error", message: err instanceof Error ? err.message : "The message didn't send." })
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5 text-[13px] text-muted-foreground">
          Name
          <input name="name" required autoComplete="name" className={`${field} h-10`} />
        </label>
        <label className="grid gap-1.5 text-[13px] text-muted-foreground">
          Email
          <input name="email" type="email" required autoComplete="email" className={`${field} h-10`} />
        </label>
      </div>
      <label className="grid gap-1.5 text-[13px] text-muted-foreground">
        Subject
        <input name="subject" required className={`${field} h-10`} />
      </label>
      <label className="grid gap-1.5 text-[13px] text-muted-foreground">
        Message
        <textarea name="message" required rows={5} className={`${field} resize-y py-2.5`} />
      </label>
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={status.kind === "sending"}
          className="inline-flex h-11 items-center rounded-md bg-foreground px-5 text-sm font-medium text-background transition-opacity hover:opacity-85 disabled:opacity-50"
        >
          {status.kind === "sending" ? "Sending…" : "Send message"}
        </button>
        <p aria-live="polite" className={`text-sm ${status.kind === "error" ? "text-destructive" : "text-muted-foreground"}`}>
          {status.kind === "sent" && "Message sent. I'll reply by email."}
          {status.kind === "error" && status.message}
        </p>
      </div>
    </form>
  )
}
