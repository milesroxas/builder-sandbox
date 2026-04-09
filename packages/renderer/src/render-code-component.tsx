import type { CodeComponentNode } from '@repo/composition-domain'
import type { ComponentType, CSSProperties, ReactNode } from 'react'
import type { RendererContext } from './render-node'
import { RenderNode } from './render-node'

export function RenderCodeComponent({
  node,
  ctx,
}: {
  node: CodeComponentNode
  ctx: RendererContext
}): ReactNode {
  const definition = ctx.componentRegistry.get(node.componentKey)

  if (!definition) {
    console.warn(`[renderer] Unknown code component: "${node.componentKey}"`)
    return null
  }

  const Component = definition.component as ComponentType<Record<string, unknown>>

  const resolvedSlots = node.slots
    ? Object.fromEntries(
        Object.entries(node.slots).map(([slotKey, children]) => [
          slotKey,
          children.map((child) => <RenderNode key={child.id} node={child} ctx={ctx} />),
        ]),
      )
    : {}

  const merged: Record<string, unknown> = {
    ...(definition.defaultProps as Record<string, unknown>),
    ...node.props,
    ...resolvedSlots,
  }

  const selected = ctx.selectedNodeId === node.id
  const wrapperStyle: CSSProperties = selected
    ? { outline: '2px solid rgb(99, 102, 241)', outlineOffset: '2px' }
    : {}

  return (
    <div data-node-id={node.id} style={wrapperStyle}>
      <Component {...merged} />
    </div>
  )
}
