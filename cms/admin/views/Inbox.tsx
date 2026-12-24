import { Link } from '@payloadcms/ui'
import type { AdminViewServerProps } from 'payload'
import React from 'react'
import { Icon } from '../brand'
import { ago, initials } from '../format'
import { Frame, guard } from './frame'
import { MessageActions, Reply } from './InboxClient'

export async function Inbox(view: AdminViewServerProps) {
  const { user, payload } = guard(view, 'admin')
  const as = { user, overrideAccess: false } as const
  const id = Number(view.searchParams?.id) || null
  const spam = view.searchParams?.show === 'spam'

  const list = await payload.find({
    collection: 'messages',
    where: { status: spam ? { equals: 'spam' } : { not_equals: 'spam' } },
    sort: '-createdAt',
    limit: 50,
    depth: 0,
    ...as,
  })
  const open = id ? (await payload.find({ collection: 'messages', where: { id: { equals: id } }, limit: 1, depth: 0, ...as })).docs[0] : undefined

  return (
    <Frame view={view}>
      <div className={open ? 'mjn-page mjn-inbox mjn-inbox--open' : 'mjn-page mjn-inbox'}>
        <div className="mjn-inbox__list">
          <header className="mjn-sectionhead">
            <h1>{spam ? 'Spam' : 'Inbox'}</h1>
            <Link href={spam ? '/admin/inbox' : '/admin/inbox?show=spam'} prefetch={false}>
              {spam ? 'Back to inbox' : 'Show spam'}
            </Link>
          </header>
          {list.docs.length ? (
            <ul className="mjn-list">
              {list.docs.map((m) => (
                <li key={m.id}>
                  <Link
                    href={`/admin/inbox?id=${m.id}${spam ? '&show=spam' : ''}`}
                    prefetch={false}
                    className={['mjn-row', m.status === 'new' && 'mjn-row--new'].filter(Boolean).join(' ')}
                    aria-current={m.id === open?.id ? 'true' : undefined}
                  >
                    <span className="mjn-dot">{m.status === 'new' && <span className="mjn-sr">Unread</span>}</span>
                    <span className="mjn-row__body">
                      <span className="mjn-row__top">
                        <span className="mjn-row__name">{m.name}</span>
                        <span className="mjn-muted">{ago(m.createdAt)}</span>
                      </span>
                      <span className="mjn-row__text">{[m.topic || m.subject, m.message].filter(Boolean).join(' · ')}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mjn-empty">{spam ? 'No spam.' : 'No messages yet. They arrive here from the contact form.'}</p>
          )}
        </div>

        {open ? (
          <article className="mjn-message">
            <header>
              <Link href={spam ? '/admin/inbox?show=spam' : '/admin/inbox'} prefetch={false} className="mjn-iconbtn mjn-message__back" aria-label="Back to inbox">
                <Icon name="back" />
              </Link>
              <span>Message</span>
              <MessageActions id={open.id} status={open.status || 'new'} />
            </header>
            <section className="mjn-message__card">
              <div className="mjn-from">
                <span aria-hidden="true">{initials(open.name)}</span>
                <div>
                  <p>{open.name}</p>
                  <p className="mjn-muted">
                    {open.email} · {ago(open.createdAt)}
                  </p>
                </div>
              </div>
              {(open.topic || open.subject) && <span className="mjn-chip">{open.topic || open.subject}</span>}
              {open.topic && open.subject && open.subject !== open.topic && <h2>{open.subject}</h2>}
              {/* Shown as plain text: links from strangers stay unclickable. */}
              <p className="mjn-message__text">{open.message}</p>
              {(open.status === 'replied' || open.telegramMessageId) && (
                <div className="mjn-chips">
                  {open.status === 'replied' && <span className="mjn-chip mjn-chip--ok">Replied</span>}
                  {open.telegramMessageId ? <span className="mjn-chip">Also sent to Telegram</span> : null}
                </div>
              )}
            </section>
            <Reply key={open.id} id={open.id} email={open.email} subject={open.subject || open.topic || 'your message'} />
          </article>
        ) : (
          <p className="mjn-empty mjn-inbox__none">{id ? 'That message is gone.' : 'Choose a message to read it.'}</p>
        )}
      </div>
    </Frame>
  )
}
