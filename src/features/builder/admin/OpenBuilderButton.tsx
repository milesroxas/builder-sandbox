'use client'

import { useDocumentInfo } from '@payloadcms/ui'
import type { ReactNode } from 'react'

/** Renders in Pages edit view — links to the visual builder for the current document. */
export function OpenBuilderButton(): ReactNode {
  const { id, collectionSlug } = useDocumentInfo()

  if (collectionSlug !== 'pages' || id === undefined) {
    return null
  }

  const href = `/admin/visual-builder?pageId=${encodeURIComponent(String(id))}`

  return (
    <a
      href={href}
      className="btn btn--style-secondary btn--size-medium"
      style={{ marginRight: '0.5rem' }}
    >
      Visual builder
    </a>
  )
}
