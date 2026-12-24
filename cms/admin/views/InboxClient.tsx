'use client'

import { toast } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import React, { useEffect, useState, useTransition } from 'react'
import { setMessageStatus } from '../actions'
import { Icon } from '../brand'

type Status = 'new' | 'read' | 'replied' | 'spam'

function useStatus(id: number) {
  const router = useRouter()
  const [busy, start] = useTransition()
  const set = (status: Status, done?: string) =>
    start(async () => {
      const res = await setMessageStatus(id, status)
      if (!res.ok) toast.error(res.error)
      else if (done) toast.success(done)
      window.dispatchEvent(new Event('mjn:inbox'))
      router.refresh()
    })
  return { busy, set }
}

export function MessageActions({ id, status }: { id: number; status: Status }) {
  const { busy, set } = useStatus(id)
  // Opening a message reads it. Only once per message: "spam" or "replied" must not be undone.
  useEffect(() => {
    if (status === 'new') set('read')
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  return status === 'spam' ? (
    <button type="button" className="mjn-btn mjn-btn--sm mjn-message__spam" disabled={busy} onClick={() => set('read', 'Moved to the inbox')}>
      Not spam
    </button>
  ) : (
    <button type="button" className="mjn-iconbtn mjn-iconbtn--danger mjn-message__spam" disabled={busy} aria-label="Mark as spam" title="Mark as spam" onClick={() => set('spam', 'Marked as spam')}>
      <Icon name="spam" />
    </button>
  )
}

/** There is no outgoing mail on the server yet, so the reply opens in your own email app. */
export function Reply({ id, email, subject }: { id: number; email: string; subject: string }) {
  const [text, setText] = useState('')
  const { busy, set } = useStatus(id)
  const href = `mailto:${encodeURIComponent(email).replace('%40', '@')}?subject=${encodeURIComponent(`Re: ${subject}`)}&body=${encodeURIComponent(text)}`
  return (
    <section className="mjn-message__card">
      <label>
        Reply by email
        <textarea rows={4} placeholder="Write your reply" value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <a className="mjn-btn mjn-btn--primary" href={href}>
        Open in email app
      </a>
      <button type="button" className="mjn-textbtn" disabled={busy} onClick={() => set('replied', 'Marked as replied')}>
        Mark as replied
      </button>
    </section>
  )
}
