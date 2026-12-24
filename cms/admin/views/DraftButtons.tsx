'use client'

import { Link, toast } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import React, { useState, useTransition } from 'react'
import { publishPost, rejectDraft } from '../actions'

export function DraftButtons({ id, canPublish, canReject }: { id: number; canPublish: boolean; canReject: boolean }) {
  const router = useRouter()
  const [busy, start] = useTransition()
  const [asking, setAsking] = useState(false)

  const act = (work: typeof publishPost, done: string) =>
    start(async () => {
      const res = await work(id)
      if (res.ok) toast.success(done)
      else toast.error(res.error)
      setAsking(false)
      router.refresh()
    })

  return (
    <div className="mjn-actions">
      {asking ? (
        <>
          <span className="mjn-muted">Delete this draft?</span>
          <button type="button" className="mjn-btn mjn-btn--sm mjn-btn--danger" disabled={busy} onClick={() => act(rejectDraft, 'Draft rejected')}>
            Delete
          </button>
          <button type="button" className="mjn-btn mjn-btn--sm" onClick={() => setAsking(false)}>
            Keep
          </button>
        </>
      ) : (
        <>
          {canPublish && (
            <button type="button" className="mjn-btn mjn-btn--sm mjn-btn--ink" disabled={busy} onClick={() => act(publishPost, 'Published')}>
              Publish
            </button>
          )}
          <Link className="mjn-btn mjn-btn--sm" href={`/admin/collections/posts/${id}`} prefetch={false}>
            Edit
          </Link>
          {canReject && (
            <button type="button" className="mjn-btn mjn-btn--sm mjn-btn--quiet" onClick={() => setAsking(true)}>
              Reject
            </button>
          )}
        </>
      )}
    </div>
  )
}
