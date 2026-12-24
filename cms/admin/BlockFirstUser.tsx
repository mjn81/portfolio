import { CreateFirstUserView } from '@payloadcms/next/views'
import type { AdminViewServerProps } from 'payload'
import React from 'react'

/**
 * Replaces Payload's "create first user" screen, which would let the first visitor of an
 * empty database take the site. The owner is made by cms/bootstrap.ts instead.
 */
export function BlockFirstUser(props: AdminViewServerProps) {
  if (process.env.NODE_ENV !== 'production') return <CreateFirstUserView {...(props as React.ComponentProps<typeof CreateFirstUserView>)} />
  return (
    <div className="mjn-welcome">
      <h1>Not set up yet</h1>
      <p>Set OWNER_EMAIL on the server and restart it. The set-password link for the owner is printed to the server log.</p>
    </div>
  )
}
