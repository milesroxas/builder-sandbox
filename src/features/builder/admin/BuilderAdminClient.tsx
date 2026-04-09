'use client'

import { BuilderWorkspace } from '@repo/builder-ui'
import type { BuilderAST } from '@repo/composition-domain'
import type { ReactNode } from 'react'
import { ensureBuilderRegistry } from '@/builder/init-builder-registry'

ensureBuilderRegistry()

export function BuilderAdminClient(props: {
  initialAst?: BuilderAST
  pageId?: number
  pageTitle?: string
}): ReactNode {
  return (
    <BuilderWorkspace
      initialAst={props.initialAst}
      pageId={props.pageId}
      pageTitle={props.pageTitle}
      mode="designer"
      previewSrc="/builder-preview"
      pagesFetchUrl="/api/pages?depth=0&limit=50"
      visualBuilderPath={(id) => `/admin/visual-builder?pageId=${String(id)}`}
    />
  )
}
