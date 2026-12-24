import type { AdminViewServerProps } from 'payload'
import React from 'react'
import type { Role } from '../../access'
import { INVITE_HOURS } from '../../invites'
import { ago } from '../format'
import { Frame, guard } from './frame'
import { PeopleClient, type Person } from './PeopleClient'

type Row = {
  id: number
  name?: string | null
  email: string
  role: Role
  invite?: { sentAt?: string | null; acceptedAt?: string | null }
  sessions?: { createdAt?: string | null }[]
}

export async function People(view: AdminViewServerProps) {
  const { user, payload } = guard(view, 'admin')
  // Straight from the database for the sessions ("last seen"); only the fields below leave the server.
  const { docs } = await payload.db.find({ collection: 'users', limit: 200, sort: 'createdAt' })
  const now = Date.now()

  const people: Person[] = (docs as unknown as Row[]).map((u) => {
    const pending = !!u.invite?.sentAt && !u.invite.acceptedAt
    const left = pending ? Math.ceil((new Date(u.invite!.sentAt!).getTime() + INVITE_HOURS * 3_600_000 - now) / 3_600_000) : 0
    const seen = (u.sessions || []).map((s) => s.createdAt || '').sort().at(-1)
    const self = u.id === user.id
    const mayManage = u.role !== 'owner' && !self && (u.role !== 'admin' || user.role === 'owner')
    return {
      id: u.id,
      name: u.name || u.email,
      sub: self ? 'You' : u.name ? u.email : '',
      role: u.role,
      status: !pending ? 'active' : left > 0 ? 'invited' : 'expired',
      hoursLeft: left,
      seen: self ? 'Now' : seen ? ago(seen, now) : pending ? 'Never' : '—',
      mayManage,
    }
  })

  return (
    <Frame view={view}>
      <div className="mjn-page mjn-people">
        <header>
          <h1>People</h1>
          <p className="mjn-lead">
            Sign-up is closed. People get in only through an invite you send, and the link works once, for {INVITE_HOURS} hours.
          </p>
        </header>
        <PeopleClient people={people} canMakeAdmins={user.role === 'owner'} />
        <section className="mjn-roles">
          <div>
            <p>Writers</p>
            <p>Write and edit their own drafts, upload images. Can&apos;t publish, see messages or change settings.</p>
          </div>
          <div>
            <p>Editors</p>
            <p>Everything writers do, plus publish any post and manage projects and media.</p>
          </div>
          <div>
            <p>Admins</p>
            <p>Everything editors do, plus the inbox, the autopilot, settings and people. Only the owner makes admins.</p>
          </div>
        </section>
      </div>
    </Frame>
  )
}
