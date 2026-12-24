'use client'

import { useFormFields } from '@payloadcms/ui'
import React, { useEffect, useState } from 'react'

/** Google preview and five quick checks, from what is in the form right now. */
export function SeoChecks() {
  const get = (name: string) => useFormFields(([fields]) => fields?.[name]?.value) // eslint-disable-line react-hooks/rules-of-hooks
  const title = String(get('title') || '')
  const metaTitle = String(get('meta.title') || '')
  const description = String(get('meta.description') || '')
  const slug = String(get('slug') || '')
  const content = String(get('content') || '')
  const cover = get('cover') as number | string | null | undefined
  const image = get('meta.image') as number | string | null | undefined

  const [alt, setAlt] = useState('')
  useEffect(() => {
    let live = true
    if (!cover) return setAlt('')
    fetch(`/api/media/${cover}?depth=0`, { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => live && setAlt(d?.alt || ''))
      .catch(() => {})
    return () => {
      live = false
    }
  }, [cover])

  const shown = metaTitle || title
  const links = new Set(content.match(/\]\((?:https?:\/\/(?:www\.)?mnajafi\.com)?\/blog\/[^)\s]+/g) || []).size
  const checks: [boolean, string][] = [
    [shown.length >= 20 && shown.length <= 65, shown ? `Title is ${shown.length} characters` : 'Title is empty'],
    [!!alt, !cover ? 'No cover image' : alt ? 'Cover has alt text' : 'Cover has no alt text'],
    [links > 0, links ? `Links to ${links} other post${links > 1 ? 's' : ''}` : 'No links to other posts'],
    [!!(image || cover), image || cover ? 'Share image ready' : 'No share image'],
    [description.length > 0 && description.length <= 160, !description ? 'Description is empty' : description.length > 160 ? `Description is ${description.length} characters (160 fit)` : 'Description is set'],
  ]
  const passed = checks.filter(([ok]) => ok).length

  return (
    <section className="mjn-seo">
      <div>
        <h3>Search and sharing</h3>
        <span className={passed === checks.length ? 'mjn-pill mjn-pill--active' : 'mjn-pill mjn-pill--invited'}>
          {passed} of {checks.length} checks
        </span>
      </div>
      <div className="mjn-serp">
        <p>mnajafi.com › blog › {slug || '…'}</p>
        <p>{shown || 'Post title'}</p>
        <p>{description || 'Add a description in the SEO tab, up to 160 characters.'}</p>
      </div>
      <ul>
        {checks.map(([ok, label]) => (
          <li key={label} className={ok ? 'is-ok' : undefined}>
            <span aria-hidden="true">{ok ? '✓' : '!'}</span>
            <span className="mjn-sr">{ok ? 'Passed: ' : 'To do: '}</span>
            {label}
          </li>
        ))}
      </ul>
    </section>
  )
}
