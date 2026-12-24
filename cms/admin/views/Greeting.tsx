'use client'

import React, { useEffect, useState } from 'react'

/** Uses the reader's own clock, so it is filled in after load. */
export function Greeting({ name }: { name: string }) {
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => setNow(new Date()), [])
  const hour = now?.getHours()
  const hello = hour === undefined ? 'Hello' : hour < 5 ? 'Good evening' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  // "Mohammad Javad Najafi" is greeted as "Mohammad Javad".
  const words = name.split(' ')
  const first = words.length > 1 ? words.slice(0, -1).join(' ') : name
  return (
    <div>
      <p className="mjn-date">{now ? now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) : ' '}</p>
      <h1>
        {hello}, {first}
      </h1>
    </div>
  )
}
