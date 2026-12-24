'use client'

import { FieldError, FieldLabel, toast, useField } from '@payloadcms/ui'
import { Marked } from 'marked'
import type { CodeFieldClientProps } from 'payload'
import React, { useLayoutEffect, useMemo, useRef, useState } from 'react'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const safeUrl = (url: string) => /^(https?:\/\/|mailto:|\/(?!\/)|#)/i.test(url)

// The preview runs inside the signed-in admin and shows other people's drafts, so raw HTML
// is shown as text and only ordinary links and pictures are kept.
const preview = new Marked({ gfm: true })
preview.use({
  renderer: {
    html: ({ text }) => esc(text),
    link({ href, tokens }) {
      const inner = this.parser.parseInline(tokens)
      return safeUrl(href) ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${inner}</a>` : inner
    },
    image: ({ href, text }) => (safeUrl(href) ? `<img src="${esc(href)}" alt="${esc(text)}">` : esc(text)),
  },
})

/** The post body: Markdown, set in the blog's reading font, with a small toolbar and a preview. */
export function MarkdownField({ field, path, readOnly }: CodeFieldClientProps & { path: string }) {
  const { value, setValue, showError, disabled } = useField<string>({ potentiallyStalePath: path })
  const box = useRef<HTMLTextAreaElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const [showing, setShowing] = useState(false)
  const [uploading, setUploading] = useState(false)
  const text = value || ''
  const locked = readOnly || disabled

  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight + 2}px`
  }, [text, showing])

  const html = useMemo(() => (showing ? (preview.parse(text, { async: false }) as string) : ''), [showing, text])

  /** Puts `before`/`after` around the selection and keeps the selection inside them. */
  const wrap = (before: string, after = '', placeholder = '') => {
    const el = box.current
    if (!el) return
    const { selectionStart: from, selectionEnd: to } = el
    const chosen = el.value.slice(from, to) || placeholder
    setValue(el.value.slice(0, from) + before + chosen + after + el.value.slice(to))
    requestAnimationFrame(() => {
      el.focus({ preventScroll: true })
      el.setSelectionRange(from + before.length, from + before.length + chosen.length)
    })
  }
  const lineStart = () => {
    const el = box.current
    return !el || el.selectionStart === 0 || el.value[el.selectionStart - 1] === '\n' ? '' : '\n\n'
  }

  const upload = async (picked: File) => {
    setUploading(true)
    try {
      const alt = picked.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ')
      const form = new FormData()
      form.append('file', picked)
      form.append('_payload', JSON.stringify({ alt }))
      const res = await fetch('/api/media', { method: 'POST', body: form, credentials: 'same-origin' })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.errors?.[0]?.message || 'Upload failed')
      wrap(`${lineStart()}![`, `](${data.doc.url})`, alt)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const tools: { label: string; name: string; run: () => void }[] = [
    { label: 'H2', name: 'Heading', run: () => wrap(`${lineStart()}## `, '', 'Section heading') },
    { label: 'B', name: 'Bold', run: () => wrap('**', '**', 'bold') },
    { label: 'I', name: 'Italic', run: () => wrap('_', '_', 'italic') },
    { label: 'Link', name: 'Link', run: () => wrap('[', '](https://)', 'link text') },
    { label: '</>', name: 'Code block', run: () => wrap(`${lineStart()}\`\`\`\n`, '\n```\n', 'code') },
    { label: uploading ? '…' : 'Image', name: 'Image', run: () => file.current?.click() },
  ]

  return (
    <div className="field-type mjn-md">
      <FieldLabel label={field.label || 'Content'} path={path} required={field.required} />
      <FieldError path={path} showError={showError} />
      <div className="mjn-md__bar" role="toolbar" aria-label="Formatting">
        {tools.map((t) => (
          <button key={t.name} type="button" aria-label={t.name} title={t.name} disabled={locked || showing || (t.name === 'Image' && uploading)} onClick={t.run}>
            {t.label}
          </button>
        ))}
        <button type="button" className="mjn-md__preview" aria-pressed={showing} onClick={() => setShowing(!showing)}>
          {showing ? 'Write' : 'Preview'}
        </button>
      </div>
      <input
        ref={file}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const picked = e.target.files?.[0]
          e.target.value = ''
          if (picked) void upload(picked)
        }}
      />
      {showing ? (
        <div className="mjn-md__out" dangerouslySetInnerHTML={{ __html: html || '<p>Nothing to show yet.</p>' }} />
      ) : (
        <textarea
          id={`field-${path}`}
          ref={box}
          className="mjn-md__box"
          aria-label="Post body in Markdown"
          placeholder="Write here. Markdown works: ## heading, **bold**, ``` code."
          value={text}
          readOnly={locked}
          onChange={(e) => setValue(e.target.value)}
        />
      )}
    </div>
  )
}
