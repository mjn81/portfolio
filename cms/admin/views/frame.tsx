import { DefaultTemplate } from '@payloadcms/next/templates'
import { redirect } from 'next/navigation'
import type { AdminViewServerProps } from 'payload'
import React from 'react'
import { atLeast, type Role } from '../../access'

/**
 * Custom views are public unless they check for themselves (Payload does not redirect them),
 * so this signs-in-and-role check comes first; the view renders only if it passes.
 */
export function guard({ initPageResult }: AdminViewServerProps, min: Role) {
  const user = initPageResult.req.user as ({ id: number; role?: Role; collection: 'users' } & Record<string, unknown>) | null
  if (!user) redirect('/admin/login')
  if (!atLeast(user, min)) redirect('/admin')
  return { user, payload: initPageResult.req.payload }
}

export function Frame({ view, children }: { view: AdminViewServerProps; children: React.ReactNode }) {
  const { initPageResult, params, searchParams } = view
  const { req, visibleEntities, permissions, locale } = initPageResult
  return (
    <DefaultTemplate
      i18n={req.i18n}
      locale={locale}
      params={params}
      payload={req.payload}
      permissions={permissions}
      searchParams={searchParams}
      user={req.user || undefined}
      visibleEntities={{ collections: visibleEntities?.collections, globals: visibleEntities?.globals }}
    >
      {children}
    </DefaultTemplate>
  )
}
