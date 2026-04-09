import type { BuilderComponentDefinition, PrimitiveDefinition } from '@repo/component-registry'
import type { BuilderAST, Node } from '@repo/composition-domain'
import type { BreakpointKey } from '@repo/design-system'
import type { ReactNode } from 'react'
import { RenderAssetReference } from './render-asset-reference'
import { RenderCodeComponent } from './render-code-component'
import { RenderPrimitive } from './render-primitive'

export type RendererContext = {
  componentRegistry: ReadonlyMap<string, BuilderComponentDefinition>
  primitiveRegistry: ReadonlyMap<string, PrimitiveDefinition>
  resolveAsset: (slug: string) => Promise<BuilderAST | null>
  resolveToken: (token: string) => string
  activeBreakpoint?: BreakpointKey
  selectedNodeId?: string
  onNodeClick?: (nodeId: string) => void
}

export function RenderNode({ node, ctx }: { node: Node; ctx: RendererContext }): ReactNode {
  switch (node.kind) {
    case 'primitive':
      return <RenderPrimitive node={node} ctx={ctx} />
    case 'code-component':
      return <RenderCodeComponent node={node} ctx={ctx} />
    case 'asset-reference':
      return <RenderAssetReference node={node} ctx={ctx} />
  }
}
