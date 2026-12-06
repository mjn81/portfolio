'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { GoogleAnalytics } from '@next/third-parties/google'

const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || 'G-PSBBEE3VYF'

type Consent = 'unknown' | 'pending' | 'granted' | 'denied'

export function CookieConsent() {
  const pathname = usePathname()
  const [consent, setConsent] = useState<Consent>('unknown')

  useEffect(() => {
    const stored = localStorage.getItem('cookie_consent')
    setConsent(stored === 'granted' || stored === 'denied' ? stored : 'pending')
  }, [])

  const decide = (value: 'granted' | 'denied') => {
    localStorage.setItem('cookie_consent', value)
    setConsent(value)
  }

  const showBanner = consent === 'pending' && !pathname?.startsWith('/admin')

  return (
    <>
      {consent === 'granted' && GA_MEASUREMENT_ID && <GoogleAnalytics gaId={GA_MEASUREMENT_ID} />}

      {showBanner && (
        <div
          role="region"
          aria-label="Cookie consent"
          className="fixed bottom-4 left-4 right-4 z-[100] mx-auto max-w-md animate-slideInUp rounded-lg border bg-surface p-5 shadow-[0_8px_30px_rgb(0_0_0/0.12)]"
        >
          <p className="text-sm leading-relaxed text-muted-foreground">
            I use Google Analytics cookies to see which pages people read. Nothing else is tracked unless you allow it.
          </p>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => decide('denied')}
              className="h-9 rounded-md border px-4 text-sm font-medium transition-colors hover:bg-muted"
            >
              Decline
            </button>
            <button
              type="button"
              onClick={() => decide('granted')}
              className="h-9 rounded-md bg-foreground px-4 text-sm font-medium text-background transition-opacity hover:opacity-85"
            >
              Allow analytics
            </button>
          </div>
        </div>
      )}
    </>
  )
}
