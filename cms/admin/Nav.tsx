'use client'

import { Link, useAuth, useNav } from '@payloadcms/ui'
import { usePathname } from 'next/navigation'
import React, { useEffect, useState } from 'react'
import { atLeast, type Role } from '../access'
import { Icon, PRODUCT, Tile, type IconName } from './brand'

type Item = { label: string; href: string; icon: IconName; min?: Role; match?: RegExp; sub?: { label: string; href: string }[] }

const items: Item[] = [
  { label: 'Overview', href: '/admin', icon: 'home', match: /^\/admin\/?$/ },
  { label: 'Inbox', href: '/admin/inbox', icon: 'inbox', min: 'admin', match: /^\/admin\/(inbox|collections\/messages)/ },
  { label: 'Posts', href: '/admin/collections/posts', icon: 'posts' },
  { label: 'Topics', href: '/admin/collections/tags', icon: 'topics' },
  {
    label: 'Autopilot',
    href: '/admin/globals/blog-autopilot',
    icon: 'autopilot',
    min: 'admin',
    match: /blog-autopilot|blog-sources|autopost-items/,
    sub: [
      { label: 'Settings', href: '/admin/globals/blog-autopilot' },
      { label: 'Sources', href: '/admin/collections/blog-sources' },
      { label: 'Found items', href: '/admin/collections/autopost-items' },
    ],
  },
  { label: 'Projects', href: '/admin/collections/projects', icon: 'projects', min: 'editor' },
  { label: 'Media', href: '/admin/collections/media', icon: 'media' },
  { label: 'People', href: '/admin/people', icon: 'people', min: 'admin', match: /^\/admin\/(people|collections\/users)/ },
  { label: 'Settings', href: '/admin/globals/site-settings', icon: 'settings', min: 'admin' },
  { label: 'Your account', href: '/admin/account', icon: 'account' },
]

export function Nav() {
  const { user } = useAuth()
  const { setNavOpen } = useNav()
  const path = usePathname() || ''
  const [unread, setUnread] = useState(0)
  const role = (user as { role?: Role } | null | undefined)?.role
  const admin = atLeast({ role }, 'admin')

  useEffect(() => {
    if (!admin) return
    let live = true
    const load = () =>
      fetch('/api/messages/count?where[status][equals]=new', { credentials: 'same-origin', cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => live && d && setUnread(d.totalDocs))
        .catch(() => {})
    void load()
    const timer = setInterval(load, 60_000)
    window.addEventListener('mjn:inbox', load)
    return () => {
      live = false
      clearInterval(timer)
      window.removeEventListener('mjn:inbox', load)
    }
  }, [admin, path])

  const close = () => {
    if (window.matchMedia('(max-width: 1024px)').matches) setNavOpen(false)
  }

  return (
    <div className="mjn-nav">
      <Link href="/admin" prefetch={false} className="mjn-brand" onClick={close}>
        <Tile size={36} />
        <span>{PRODUCT}</span>
      </Link>
      <ul>
        {items
          .filter((i) => !i.min || atLeast({ role }, i.min))
          .map((i) => {
            const active = i.match ? i.match.test(path) : path.startsWith(i.href)
            return (
              <li key={i.label}>
                <Link href={i.href} prefetch={false} className="mjn-nav__link" aria-current={active ? 'page' : undefined} onClick={close}>
                  <Icon name={i.icon} />
                  {i.label}
                  {i.label === 'Inbox' && unread > 0 && (
                    <span className="mjn-nav__badge">
                      {unread}
                      <span className="mjn-sr"> unread</span>
                    </span>
                  )}
                </Link>
                {active && i.sub && (
                  <ul className="mjn-nav__sub">
                    {i.sub.map((s) => (
                      <li key={s.href}>
                        <Link href={s.href} prefetch={false} aria-current={path.startsWith(s.href) ? 'page' : undefined} onClick={close}>
                          {s.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            )
          })}
      </ul>
    </div>
  )
}
