import React from 'react'

export const PRODUCT = 'MJN Studio'

/** The M mark: navy strokes and dots, the last dot purple, on the light striped tile. */
export function Tile({ size = 36 }: { size?: number }) {
  return (
    <span className="mjn-tile" style={{ width: size, height: size, borderRadius: size * 0.3 }} aria-hidden="true">
      <span className="mjn-tile__stripes" />
      <svg viewBox="0 0 32 32" width={size * 0.64} height={size * 0.64}>
        <path d="M6 25V7L16 17L26 7V25" fill="none" stroke="#0f1b5c" strokeWidth="2.8" strokeLinejoin="round" />
        <g fill="#0f1b5c">
          <circle cx="6" cy="25" r="3.2" />
          <circle cx="6" cy="7" r="3.2" />
          <circle cx="16" cy="17" r="3.2" />
          <circle cx="26" cy="7" r="3.2" />
        </g>
        <circle cx="26" cy="25" r="3.2" fill="#6d28d9" />
      </svg>
    </span>
  )
}

const paths = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  inbox: 'M4 6h16v12H4z M4 7l8 6 8-6',
  posts: 'M6 3h9l4 4v14H6z M14 3v5h5 M9 13h7 M9 17h7',
  topics: 'M4 4h7l9 9-7 7-9-9z M8.5 8.5h.01',
  autopilot: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6',
  projects: 'M3 7h18v13H3z M8 7V4h8v3',
  media: 'M3 5h18v14H3z M21 16l-5-5-8 8 M9 11a2 2 0 1 0 0-.01',
  people: 'M9 11.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7 M2.500 20c.8-3.600 3.400-5.500 6.500-5.500s5.700 1.900 6.500 5.500 M16 4.500a3.500 3.500 0 0 1 0 7 M18 14.800c1.800.7 3 2.400 3.500 5.200',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6 M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M5.300 18.700l2.100-2.100M16.600 7.400l2.100-2.100',
  account: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M4.5 20c.9-3.8 3.9-6 7.5-6s6.6 2.2 7.5 6',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  plus: 'M12 5v14M5 12h14',
  back: 'M15 5l-7 7 7 7',
  spam: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18 M5.600 5.600l12.800 12.800',
} as const

export type IconName = keyof typeof paths

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name === 'more' ? 3.2 : 2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  )
}
