'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AltchaField } from '@/components/site/altcha-field'

/** Must match LOGIN_CHECK_COOKIE in cms/spam/login-guard.ts (kept here so no server code ships to the browser). */
const COOKIE = 'mjn_login_check'

function setCheck(solution: string | null) {
  const secure = location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = solution
    ? `${COOKIE}=${encodeURIComponent(solution)}; Path=/api/users; Max-Age=540; SameSite=Strict${secure}`
    : `${COOKIE}=; Path=/api/users; Max-Age=0; SameSite=Strict${secure}`
}

/**
 * The "I'm not a robot" check on the sign-in page, placed between the password and the button.
 * The solved check travels to /api/users/login as a short-lived cookie, and the server spends it
 * (cms/spam/login-guard.ts). Signing in without it is stopped here first, with a hint.
 */
export function LoginCheck() {
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  const [round, setRound] = useState(0)
  const [nudge, setNudge] = useState(false)
  const solved = useRef(false)

  // Keep a slot just above the submit button, even if Payload re-renders the form.
  useEffect(() => {
    const place = () => {
      const form = document.querySelector<HTMLFormElement>('form.login__form')
      const submit = form?.querySelector('.form-submit')
      if (!form || !submit) return
      let el = form.querySelector<HTMLElement>('.mjn-login-check')
      if (!el) {
        el = document.createElement('div')
        el.className = 'mjn-login-check'
      }
      if (el.nextElementSibling !== submit) form.insertBefore(el, submit)
      setSlot((cur) => (cur === el ? cur : el))
    }
    place()
    const watch = new MutationObserver(place)
    watch.observe(document.body, { childList: true, subtree: true })
    return () => watch.disconnect()
  }, [])

  // Stop a sign-in without the check; after one with it, the check is spent, so start a fresh one.
  useEffect(() => {
    const form = slot?.closest('form')
    if (!form) return
    const onSubmit = (e: Event) => {
      if (!solved.current) {
        e.preventDefault()
        e.stopPropagation()
        setNudge(true)
        return
      }
      solved.current = false
      setTimeout(() => setRound((r) => r + 1), 1500)
    }
    form.addEventListener('submit', onSubmit, true)
    return () => form.removeEventListener('submit', onSubmit, true)
  }, [slot])

  useEffect(() => () => setCheck(null), [])

  if (!slot) return null
  return createPortal(
    <>
      <AltchaField
        key={round}
        done={["You\u2019re good to sign in", "Checked, good for one sign-in"]}
        onChange={(solution) => {
          solved.current = !!solution
          setCheck(solution)
          if (solution) setNudge(false)
        }}
      />
      {nudge && (
        <p className="mjn-login-check__hint" role="alert">
          Press &ldquo;I&apos;m not a robot&rdquo; first, then sign in.
        </p>
      )}
    </>,
    slot,
  )
}
