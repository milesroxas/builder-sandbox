import type { AssetReferenceNode, Node, StyleProps } from '@repo/composition-domain'
import { validateAST } from '@repo/composition-domain'
import { type ReactNode, use } from 'react'
import type { RendererContext } from './render-node'
import { RenderNode } from './render-node'

export function RenderAssetReference({
  node,
  ctx,
}: {
  node: AssetReferenceNode
  ctx: RendererContext
}): ReactNode {
  const ast = use(ctx.resolveAsset(node.assetSlug))

  if (!ast) {
    console.warn(`[renderer] Asset not found: "${node.assetSlug}"`)
    return null
  }

  const registriesUnknown = ctx.componentRegistry as ReadonlyMap<string, unknown>
  const primUnknown = ctx.primitiveRegistry as ReadonlyMap<string, unknown>
  const result = validateAST(ast, registriesUnknown, primUnknown)
  if (!result.ok) {
    console.warn(`[renderer] Invalid asset AST: "${node.assetSlug}"`, result.error)
    return null
  }

  const resolvedRoot = node.overrides
    ? applyOverrides(result.value.rootNode, node.overrides)
    : result.value.rootNode

  return <RenderNode node={resolvedRoot} ctx={ctx} />
}

function applyOverrides(
  rootNode: Node,
  overrides: NonNullable<AssetReferenceNode['overrides']>,
): Node {
  if (!overrides.content && !overrides.styleRegions) {
    return rootNode
  }

  if (rootNode.kind === 'primitive') {
    return {
      ...rootNode,
      content: overrides.content ? { ...rootNode.content, ...overrides.content } : rootNode.content,
      style: overrides.styleRegions?.root
        ? ({ ...rootNode.style, ...overrides.styleRegions.root } as StyleProps)
        : rootNode.style,
    }
  }

  if (rootNode.kind === 'code-component') {
    return {
      ...rootNode,
      props: overrides.content ? { ...rootNode.props, ...overrides.content } : rootNode.props,
      styleRegions: overrides.styleRegions
        ? mergeStyleRegions(rootNode.styleRegions, overrides.styleRegions)
        : rootNode.styleRegions,
    }
  }

  return rootNode
}

function mergeStyleRegions(
  base: Record<string, StyleProps> | undefined,
  overrides: Record<string, Partial<StyleProps>>,
): Record<string, StyleProps> {
  const merged: Record<string, StyleProps> = { ...(base ?? {}) }
  for (const [key, value] of Object.entries(overrides)) {
    merged[key] = { ...(merged[key] ?? {}), ...value } as StyleProps
  }
  return merged
}
