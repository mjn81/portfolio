'use client'

import { Link, useAuth, useNav } from '@payloadcms/ui'
import { Bitter, Geist } from 'next/font/google'
import { usePathname, useSearchParams } from 'next/navigation'
import React, { useEffect } from 'react'
import { atLeast, type Role } from '../access'
import { Icon, PRODUCT, Tile, type IconName } from './brand'

const geist = Geist({ subsets: ['latin'], display: 'swap' })
const bitter = Bitter({ subsets: ['latin'], weight: ['400', '600', '700', '800'], display: 'swap' })

/**
 * Wraps every admin page: the blog's fonts, the phone header and bottom tab bar, and the
 * greeting above the set-password form (the page invite links open).
 */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const { navOpen, setNavOpen } = useNav()
  const path = usePathname() || ''
  const query = useSearchParams()
  // Payload starts with the menu closed below 1440px; the design keeps it open on any desktop.
  const signedIn = !!user
  useEffect(() => {
    if (!signedIn) return
    const timer = setTimeout(() => {
      if (window.matchMedia('(min-width: 1025px) and (max-width: 1440px)').matches) setNavOpen(true)
    }, 350)
    return () => clearTimeout(timer)
  }, [signedIn, setNavOpen])
  const role = (user as { role?: Role } | null | undefined)?.role
  const admin = atLeast({ role }, 'admin')

  const signedOut = /^\/admin\/(login|reset|forgot|logout|create-first-user|inactivity)/.test(path)
  const inside = !!user && !signedOut
  // A document being edited keeps Payload's own header (breadcrumbs and back); a message has its own.
  const editing = /^\/admin\/collections\/[^/]+\/[^/]+/.test(path)
  const message = path === '/admin/inbox' && !!query.get('id')
  const phoneHeader = inside && !editing && !message

  const tabs: { label: string; icon: IconName; href: string; active: boolean }[] = [
    { label: 'Home', icon: 'home', href: '/admin', active: path === '/admin' },
    ...(admin ? [{ label: 'Inbox', icon: 'inbox' as const, href: '/admin/inbox', active: path.startsWith('/admin/inbox') }] : []),
    { label: 'Posts', icon: 'posts', href: '/admin/collections/posts', active: path.startsWith('/admin/collections/posts') },
    ...(admin
      ? [{ label: 'Autopilot', icon: 'autopilot' as const, href: '/admin/globals/blog-autopilot', active: /blog-autopilot|blog-sources|autopost-items/.test(path) }]
      : [{ label: 'Media', icon: 'media' as const, href: '/admin/collections/media', active: path.startsWith('/admin/collections/media') }]),
  ]

  return (
    <div className={['mjn-shell', inside && 'mjn-shell--in', phoneHeader && 'mjn-shell--phonehead', inside && !message && 'mjn-shell--tabs'].filter(Boolean).join(' ')}>
      <style>{`:root{--mjn-font-ui:${geist.style.fontFamily};--mjn-font-head:${bitter.style.fontFamily}}`}</style>
      {phoneHeader && (
        <header className="mjn-phonehead">
          <Link href="/admin" prefetch={false} className="mjn-brand">
            <Tile size={34} />
            <span>{PRODUCT}</span>
          </Link>
          <Link href="/admin/collections/posts/create" prefetch={false} className="mjn-phonehead__new" aria-label="New post">
            <Icon name="plus" />
          </Link>
        </header>
      )}
      {path.startsWith('/admin/reset/') && !user && (
        <div className="mjn-welcome mjn-welcome--reset">
          <Tile size={56} />
          <h1>Set your password</h1>
          <p>Welcome to {PRODUCT}. Choose a password and you are in. This link works once.</p>
        </div>
      )}
      {children}
      {inside && !message && (
        <nav className="mjn-tabs" aria-label="Admin sections" style={{ gridTemplateColumns: `repeat(${tabs.length + 1}, minmax(0, 1fr))` }}>
          {tabs.map((t) => (
            <Link key={t.label} href={t.href} prefetch={false} aria-current={t.active ? 'page' : undefined} onClick={() => setNavOpen(false)}>
              <Icon name={t.icon} size={22} />
              {t.label}
            </Link>
          ))}
          <button type="button" aria-expanded={navOpen} onClick={() => setNavOpen(!navOpen)}>
            <Icon name="more" size={22} />
            More
          </button>
        </nav>
      )}
    </div>
  )
}
