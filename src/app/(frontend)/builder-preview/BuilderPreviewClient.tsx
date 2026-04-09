'use client'

import { useCanvasInteractionReport, usePreviewSync } from '@repo/builder-ui'
import { getComponentRegistry, getPrimitiveRegistry } from '@repo/component-registry'
import type { BuilderAST } from '@repo/composition-domain'
import { BuilderASTSchema, CURRENT_SCHEMA_VERSION, validateAST } from '@repo/composition-domain'
import { resolveToken } from '@repo/design-system'
import { RenderNode } from '@repo/renderer'
import { type ReactNode, useCallback, useMemo, useState } from 'react'
import { ensureBuilderRegistry } from '@/builder/init-builder-registry'

ensureBuilderRegistry()

const initialAst: BuilderAST = {
  schemaVersion: CURRENT_SCHEMA_VERSION,
  rootNode: {
    id: 'root',
    kind: 'primitive',
    primitive: 'stack',
    children: [
      {
        id: 'h',
        kind: 'primitive',
        primitive: 'heading',
        content: { level: 2, text: 'Preview' },
      },
      {
        id: 'p',
        kind: 'primitive',
        primitive: 'text',
        content: {
          text: 'Live preview listens for postMessage AST_UPDATE (validated with Zod + validateAST).',
        },
      },
    ],
  },
}

export function BuilderPreviewClient(): ReactNode {
  const [ast, setAst] = useState<BuilderAST>(initialAst)
  const [selectedNodeId, setSelectedNodeId] = useState<string>(initialAst.rootNode.id)

  const onASTUpdate = useCallback((next: BuilderAST) => {
    const parsed = BuilderASTSchema.safeParse(next)
    if (!parsed.success) {
      return
    }
    const v = validateAST(
      parsed.data,
      getComponentRegistry() as ReadonlyMap<string, unknown>,
      getPrimitiveRegistry() as ReadonlyMap<string, unknown>,
    )
    if (!v.ok) {
      console.warn('[builder-preview]', v.error)
      return
    }
    setAst(v.value)
  }, [])

  usePreviewSync({
    onASTUpdate,
    onParentSelectNode: (nodeId) => setSelectedNodeId(nodeId),
  })

  useCanvasInteractionReport()

  const ctx = useMemo(
    () => ({
      componentRegistry: getComponentRegistry(),
      primitiveRegistry: getPrimitiveRegistry(),
      resolveAsset: async () => null,
      resolveToken,
      selectedNodeId,
    }),
    [selectedNodeId],
  )

  return (
    <div className="container py-10">
      <RenderNode node={ast.rootNode} ctx={ctx} />
    </div>
  )
}
