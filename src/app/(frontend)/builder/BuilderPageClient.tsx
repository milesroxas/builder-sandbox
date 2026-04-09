'use client'

import { BuilderWorkspace } from '@repo/builder-ui'
import type { BuilderAST } from '@repo/composition-domain'
import type { ReactNode } from 'react'
import { ensureBuilderRegistry } from '@/builder/init-builder-registry'

ensureBuilderRegistry()

export function BuilderPageClient(props: {
  mode: 'designer' | 'content'
  pageId?: number
  pageTitle?: string
  initialAst?: BuilderAST
}): ReactNode {
  return (
    <BuilderWorkspace
      mode={props.mode}
      previewSrc="/builder-preview"
      pageId={props.pageId}
      pageTitle={props.pageTitle}
      initialAst={props.initialAst}
      pagesFetchUrl="/api/pages?depth=0&limit=50"
      visualBuilderPath={(id) => `/builder?pageId=${encodeURIComponent(String(id))}`}
    />
  )
}
