import React from 'react'
import { PRODUCT, Tile } from './brand'

/** Login and other signed-out screens. */
export function Logo() {
  return (
    <span className="mjn-logo">
      <Tile size={56} />
      <span>{PRODUCT}</span>
    </span>
  )
}

export function NavIcon() {
  return <Tile size={26} />
}
