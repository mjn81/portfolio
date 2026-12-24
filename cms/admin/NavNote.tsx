import React from 'react'
import { PRODUCT } from './brand'

export function NavNote() {
  if (!process.env.TELEGRAM_BOT_TOKEN) return null
  return (
    <div className="mjn-note">
      <p>Telegram linked</p>
      <p>New messages and drafts also reach {PRODUCT}.</p>
    </div>
  )
}
