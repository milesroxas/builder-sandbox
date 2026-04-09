'use client'

import type { ReactNode } from 'react'
import { useCallback, useEffect, useState } from 'react'

type TemplateRow = { id: number; name: string; slug: string; type?: string }

export function CreatePageFromTemplatePanel(): ReactNode {
  const [templates, setTemplates] = useState<TemplateRow[]>([])
  const [templateId, setTemplateId] = useState<string>('')
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    let cancel = false
    void (async () => {
      try {
        const res = await fetch('/api/builder-templates?depth=0&limit=200', {
          credentials: 'include',
        })
        if (!res.ok || cancel) {
          return
        }
        const json: unknown = await res.json()
        if (!json || typeof json !== 'object' || !('docs' in json)) {
          return
        }
        const docs = (json as { docs: Record<string, unknown>[] }).docs
        if (!Array.isArray(docs)) {
          return
        }
        const rows = docs
          .map((d) => ({
            id: Number(d.id),
            name: String(d.name ?? ''),
            slug: String(d.slug ?? ''),
            type: typeof d.type === 'string' ? d.type : undefined,
          }))
          .filter((r) => Number.isFinite(r.id))
        if (!cancel) {
          setTemplates(rows)
        }
      } catch {
        /* ignore */
      }
    })()
    return () => {
      cancel = true
    }
  }, [])

  const submit = useCallback(async () => {
    const tid = Number.parseInt(templateId, 10)
    if (!Number.isFinite(tid) || !title.trim() || !slug.trim()) {
      setErr('Template, title, and slug are required.')
      return
    }
    setBusy(true)
    setErr(null)
    try {
      const res = await fetch('/api/builder-page-from-template', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ templateId: tid, title: title.trim(), slug: slug.trim() }),
      })
      if (!res.ok) {
        setErr('Could not create page.')
        setBusy(false)
        return
      }
      const json: unknown = await res.json()
      const pageId =
        json && typeof json === 'object' && 'pageId' in json
          ? Number((json as { pageId: unknown }).pageId)
          : Number.NaN
      if (Number.isFinite(pageId)) {
        window.location.href = `/admin/visual-builder?pageId=${pageId}`
      }
    } catch {
      setErr('Request failed.')
    }
    setBusy(false)
  }, [slug, templateId, title])

  return (
    <div
      className="template-tool"
      style={{
        marginBottom: '1rem',
        padding: '1rem',
        border: '1px solid var(--theme-elevation-150)',
        borderRadius: 'var(--border-radius-m)',
      }}
    >
      <p style={{ fontWeight: 600, marginBottom: '0.5rem' }}>New page from template</p>
      <div className="field-type" style={{ marginBottom: '0.75rem' }}>
        <label className="field-label" htmlFor="tpl-pick">
          Template
        </label>
        <select
          id="tpl-pick"
          className="field-input"
          value={templateId}
          onChange={(e) => setTemplateId(e.target.value)}
        >
          <option value="">—</option>
          {templates.map((t) => (
            <option key={t.id} value={String(t.id)}>
              {t.name} ({t.slug})
            </option>
          ))}
        </select>
      </div>
      <div className="field-type" style={{ marginBottom: '0.75rem' }}>
        <label className="field-label" htmlFor="tpl-title">
          Page title
        </label>
        <input
          id="tpl-title"
          className="field-input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>
      <div className="field-type" style={{ marginBottom: '0.75rem' }}>
        <label className="field-label" htmlFor="tpl-slug">
          Page slug
        </label>
        <input
          id="tpl-slug"
          className="field-input"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
        />
      </div>
      {err ? (
        <p
          style={{ color: 'var(--theme-error-500)', fontSize: '0.875rem', marginBottom: '0.5rem' }}
        >
          {err}
        </p>
      ) : null}
      <button
        type="button"
        className="btn btn--style-primary"
        disabled={busy}
        onClick={() => void submit()}
      >
        {busy ? 'Creating…' : 'Create draft page'}
      </button>
    </div>
  )
}
