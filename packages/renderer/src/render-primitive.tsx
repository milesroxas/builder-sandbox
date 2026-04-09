import type { PrimitiveNode } from '@repo/composition-domain'
import type { ReactNode } from 'react'
import type { RendererContext } from './render-node'
import { RenderNode } from './render-node'
import { resolveStyleProps } from './resolve-style'

export function RenderPrimitive({
  node,
  ctx,
}: {
  node: PrimitiveNode
  ctx: RendererContext
}): ReactNode {
  const definition = ctx.primitiveRegistry.get(node.primitive)

  if (!definition) {
    console.warn(`[renderer] Unknown primitive: "${node.primitive}"`)
    return null
  }

  const { className, style } = resolveStyleProps(node.style, ctx.resolveToken)
  const Component = definition.render
  const selected = ctx.selectedNodeId === node.id
  const outlineStyle = selected
    ? { outline: '2px solid rgb(99, 102, 241)', outlineOffset: '2px' }
    : {}

  return (
    <Component
      content={node.content ?? {}}
      style={node.style ?? {}}
      className={className}
      inlineStyle={{ ...style, ...outlineStyle }}
      data-node-id={node.id}
    >
      {node.children?.map((child) => (
        <RenderNode key={child.id} node={child} ctx={ctx} />
      ))}
    </Component>
  )
}
