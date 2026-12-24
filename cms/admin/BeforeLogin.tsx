import React from 'react'

export function BeforeLogin() {
  return (
    <div className="mjn-welcome">
      <h1>Sign in</h1>
      <p>Sign-up is closed. Accounts are made by invitation.</p>
      {/* Without email there is nothing "Forgot password?" could send. */}
      {!process.env.SMTP_HOST && <style>{`.login a[href$='/forgot']{display:none}`}</style>}
    </div>
  )
}
