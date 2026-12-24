"use client"

import { useEffect } from "react"
import { ErrorLayout, PageLink } from "@/components/site/error-views"
import { SERVER_ERROR_ART } from "@/components/site/error-art"

export default function SiteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <ErrorLayout
      code="Error 500"
      title={<>The server<br className="hidden sm:inline" /> tripped up</>}
      lead="Something went wrong while loading this page. The error is logged, so I will see it. Try again in a moment, or head back home."
      art={SERVER_ERROR_ART}
      actions={
        <>
          <button type="button" className="pbtn" onClick={() => reset()}>Try again</button>
          <PageLink href="/">Go home</PageLink>
        </>
      }
      footer={error.digest ? <p className="mt-10 font-mono text-xs text-[var(--s-muted)]">Reference: {error.digest}</p> : null}
    />
  )
}
