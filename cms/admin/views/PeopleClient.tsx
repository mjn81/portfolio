'use client'

import { toast } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import React, { useState, useTransition } from 'react'
import type { Role } from '../../access'
import { cancelPending, changeRole, invitePerson, resendInvite } from '../actions'

export type Person = {
  id: number
  name: string
  sub: string
  role: Role
  status: 'active' | 'invited' | 'expired'
  hoursLeft: number
  seen: string
  mayManage: boolean
}

const roles: { value: Role; label: string; hint: string }[] = [
  { value: 'writer', label: 'Writer', hint: 'Writes drafts, you publish' },
  { value: 'editor', label: 'Editor', hint: 'Publishes any post' },
  { value: 'admin', label: 'Admin', hint: 'Everything, people too' },
]
const roleName: Record<Role, string> = { owner: 'Owner', admin: 'Admin', editor: 'Editor', writer: 'Writer' }

export function PeopleClient({ people, canMakeAdmins }: { people: Person[]; canMakeAdmins: boolean }) {
  const router = useRouter()
  const [busy, start] = useTransition()
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<Role>('writer')
  const [link, setLink] = useState<{ email: string; url: string } | null>(null)
  const [error, setError] = useState('')
  const [cancelling, setCancelling] = useState<number | null>(null)
  const offered = roles.filter((r) => r.value !== 'admin' || canMakeAdmins)

  const act = <T,>(work: () => Promise<({ ok: true } & T) | { ok: false; error: string }>, done: (res: T) => void) =>
    start(async () => {
      setError('')
      const res = await work()
      if (res.ok) done(res)
      else setError(res.error)
      router.refresh()
    })

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url)
      toast.success('Link copied')
    } catch {
      toast.error('Could not copy. Select the link and copy it yourself.')
    }
  }

  return (
    <>
      <form
        className="mjn-invite"
        onSubmit={(e) => {
          e.preventDefault()
          act(
            () => invitePerson(email, role),
            (res) => {
              setLink(res)
              setEmail('')
            },
          )
        }}
      >
        <h2>Invite someone</h2>
        <div className="mjn-invite__fields">
          <label className="mjn-invite__email">
            Email
            <input type="email" required placeholder="name@example.com" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <fieldset>
            <legend>Role</legend>
            <div>
              {offered.map((r) => (
                <label key={r.value} className={role === r.value ? 'is-on' : undefined}>
                  <span>
                    <input type="radio" name="role" value={r.value} checked={role === r.value} onChange={() => setRole(r.value)} />
                    {r.label}
                  </span>
                  <small>{r.hint}</small>
                </label>
              ))}
            </div>
          </fieldset>
          <button type="submit" className="mjn-btn mjn-btn--primary" disabled={busy}>
            {busy ? 'Working…' : 'Send invite'}
          </button>
        </div>
        {link && (
          <div className="mjn-link" role="status">
            <p>
              Invite link for <strong>{link.email}</strong>. Send it to them yourself: it works once, for 48 hours, and is not shown again.
            </p>
            <div>
              <input readOnly value={link.url} aria-label="Invite link" onFocus={(e) => e.target.select()} />
              <button type="button" className="mjn-btn mjn-btn--sm mjn-btn--ink" onClick={() => copy(link.url)}>
                Copy
              </button>
            </div>
          </div>
        )}
        {error && (
          <p className="mjn-error" role="alert">
            {error}
          </p>
        )}
      </form>

      <section aria-labelledby="mjn-access">
        <h2 id="mjn-access">Who has access</h2>
        <div className="mjn-tablebox">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Role</th>
                <th>Status</th>
                <th>Last seen</th>
                <th>
                  <span className="mjn-sr">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {people.map((p) => (
                <tr key={p.id}>
                  <td>
                    <strong>{p.name}</strong>
                    <small>{p.sub}</small>
                  </td>
                  <td>
                    {p.mayManage ? (
                      <select aria-label={`Role of ${p.name}`} value={p.role} disabled={busy} onChange={(e) => act(() => changeRole(p.id, e.target.value as Role), () => toast.success('Role changed'))}>
                        {offered.map((r) => (
                          <option key={r.value} value={r.value}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      roleName[p.role]
                    )}
                  </td>
                  <td>
                    <span className={`mjn-pill mjn-pill--${p.status}`}>
                      {p.status === 'active' ? 'Active' : p.status === 'invited' ? `Invite sent, ${p.hoursLeft}h left` : 'Expired'}
                    </span>
                  </td>
                  <td className="mjn-muted">{p.seen}</td>
                  <td className="mjn-tableactions">
                    {p.status !== 'active' &&
                      p.mayManage &&
                      (cancelling === p.id ? (
                        <>
                          <button type="button" className="mjn-textbtn mjn-textbtn--danger" disabled={busy} onClick={() => act(() => cancelPending(p.id), () => { setLink(null); setCancelling(null) })}>
                            Yes, cancel invite
                          </button>
                          <button type="button" className="mjn-textbtn" onClick={() => setCancelling(null)}>
                            Keep
                          </button>
                        </>
                      ) : (
                        <>
                          <button type="button" className="mjn-textbtn" disabled={busy} onClick={() => act(() => resendInvite(p.id), setLink)}>
                            Resend
                          </button>
                          <button type="button" className="mjn-textbtn mjn-textbtn--danger" onClick={() => setCancelling(p.id)}>
                            Cancel
                          </button>
                        </>
                      ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}
