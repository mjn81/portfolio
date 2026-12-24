"use client"

import { useEffect, useRef } from "react"

/**
 * A Recraft drawing for the 404 and error pages (public/errors). It is fetched and set
 * inline rather than shown as an <img>, so its colours follow the page's palette and dark
 * mode; Next embeds the 404 tree in every page, so the drawing must not be in the markup.
 */
export function ErrorArt({ name, className = "" }: { name: "not-found" | "server-error"; className?: string }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let live = true
    fetch(`/errors/${name}.svg`)
      .then((r) => (r.ok ? r.text() : ""))
      .then((svg) => {
        if (live && box.current && svg.startsWith("<svg")) {
          box.current.innerHTML = svg
          box.current.dataset.ready = ""
        }
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [name])
  return <div ref={box} aria-hidden className={`error-art ${className}`} />
}
