import { Link } from '@payloadcms/ui'
import type { AdminViewServerProps } from 'payload'
import React from 'react'
import { atLeast, type Role } from '../../access'
import { Icon } from '../brand'
import { ago } from '../format'
import { DraftButtons } from './DraftButtons'
import { Greeting } from './Greeting'

type User = { id: number; name?: string | null; email: string; role?: Role; collection: 'users' }

export async function Dashboard({ payload, initPageResult }: AdminViewServerProps) {
  const user = initPageResult.req.user as unknown as User
  const admin = atLeast(user, 'admin')
  const editor = atLeast(user, 'editor')
  // Everything is asked for as this user, so writers only ever get their own posts.
  const as = { user, overrideAccess: false } as const

  const [drafts, draftCount, published, unread, messages, writing, autopilot] = await Promise.all([
    payload.find({ collection: 'posts', where: { _status: { equals: 'draft' } }, draft: true, sort: '-updatedAt', limit: 4, depth: 1, ...as }),
    payload.count({ collection: 'posts', where: { _status: { equals: 'draft' } }, ...as }),
    payload.count({ collection: 'posts', where: { _status: { equals: 'published' } }, ...as }),
    admin ? payload.count({ collection: 'messages', where: { status: { equals: 'new' } }, ...as }) : null,
    admin ? payload.find({ collection: 'messages', where: { status: { not_equals: 'spam' } }, sort: '-createdAt', limit: 4, depth: 0, ...as }) : null,
    admin ? payload.find({ collection: 'autopost-items', where: { status: { equals: 'writing' } }, limit: 2, depth: 1, ...as }) : null,
    admin ? payload.findGlobal({ slug: 'blog-autopilot', ...as }) : null,
  ])

  const next =
    autopilot?.enabled && autopilot.lastRunAt
      ? new Date(new Date(autopilot.lastRunAt).getTime() + (autopilot.checkEveryHours || 6) * 3_600_000)
      : null

  return (
    <div className="mjn-page mjn-overview">
      <header className="mjn-head">
        <Greeting name={user.name || user.email.split('@')[0]!} />
        <div className="mjn-head__actions">
          <a className="mjn-btn" href="/" target="_blank" rel="noopener">
            View site
          </a>
          <Link className="mjn-btn mjn-btn--primary" href="/admin/collections/posts/create" prefetch={false}>
            <Icon name="plus" size={16} />
            New post
          </Link>
        </div>
      </header>

      <section className="mjn-stats" aria-label="At a glance">
        {unread && <Stat label="New messages" value={unread.totalDocs} href="/admin/inbox" />}
        <Stat label={editor ? 'Drafts to review' : 'Your drafts'} value={draftCount.totalDocs} href="/admin/collections/posts?where[_status][equals]=draft" violet />
        <Stat label={editor ? 'Published posts' : 'Your published posts'} value={published.totalDocs} href="/admin/collections/posts?where[_status][equals]=published" />
        {admin && (
          <a className="mjn-stat mjn-stat--link" href="https://analytics.google.com/" target="_blank" rel="noopener">
            <p>Visitors</p>
            <p>Google Analytics</p>
          </a>
        )}
      </section>

      <div className="mjn-columns">
        {messages && (
          <section aria-labelledby="mjn-inbox">
            <div className="mjn-sectionhead">
              <h2 id="mjn-inbox">Inbox</h2>
              <Link href="/admin/inbox" prefetch={false}>
                All messages
              </Link>
            </div>
            {messages.docs.length ? (
              <ul className="mjn-list">
                {messages.docs.map((m) => (
                  <li key={m.id}>
                    <Link href={`/admin/inbox?id=${m.id}`} prefetch={false} className={m.status === 'new' ? 'mjn-row mjn-row--new' : 'mjn-row'}>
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
              <p className="mjn-empty">No messages yet. They arrive here from the contact form.</p>
            )}
          </section>
        )}

        <section aria-labelledby="mjn-drafts">
          <div className="mjn-sectionhead">
            <h2 id="mjn-drafts">{admin ? 'Drafts waiting' : editor ? 'Drafts to review' : 'Your drafts'}</h2>
            {admin ? (
              <Link href="/admin/globals/blog-autopilot" prefetch={false}>
                Autopilot settings
              </Link>
            ) : (
              <Link href="/admin/collections/posts" prefetch={false}>
                All posts
              </Link>
            )}
          </div>
          <div className="mjn-cards">
            {drafts.docs.map((post, i) => {
              const seo = (post as { meta?: { title?: string | null; description?: string | null } }).meta
              const author = typeof post.author === 'object' ? post.author?.name || post.author?.email : null
              const auto = !!post.source?.item
              const facts = [
                post.source?.name ? `From ${post.source.name}` : author ? `By ${author}` : null,
                post.readTime || `${Math.max(1, Math.round((post.content || '').split(/\s+/).length / 220))} min read`,
                seo?.title && seo?.description ? 'SEO check passed' : 'Search description missing',
              ]
              return (
                <article key={post.id} className={i === 0 ? 'mjn-card mjn-card--first' : 'mjn-card'}>
                  <div>
                    <h3>{post.title || 'Untitled draft'}</h3>
                    <p className="mjn-muted">{facts.filter(Boolean).join(' · ')}</p>
                  </div>
                  <DraftButtons id={post.id} canPublish={editor} canReject={editor && auto} />
                </article>
              )
            })}
            {writing?.docs.map((item) => (
              <article key={`w${item.id}`} className="mjn-card">
                <h3>{item.title || item.url}</h3>
                <p className="mjn-muted">{typeof item.source === 'object' && item.source ? `From ${item.source.name} · ` : ''}Writing now…</p>
                <div className="mjn-progress" role="progressbar" aria-label="Writing">
                  <span />
                </div>
              </article>
            ))}
            {!drafts.docs.length && !writing?.docs.length && <p className="mjn-empty">No drafts waiting.</p>}
            {admin && (
              <p className="mjn-muted mjn-foot">
                {autopilot?.enabled
                  ? `${next ? `Next check of your sources around ${next.toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Amsterdam' })}. ` : ''}${autopilot.mode === 'auto' ? 'The autopilot publishes on its own.' : 'Drafts wait for you before anything goes live.'}`
                  : 'The autopilot is off.'}
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

function Stat({ label, value, href, violet }: { label: string; value: number; href: string; violet?: boolean }) {
  return (
    <Link href={href} prefetch={false} className={violet ? 'mjn-stat mjn-stat--violet' : 'mjn-stat'}>
      <p>{label}</p>
      <p>{value}</p>
    </Link>
  )
}
