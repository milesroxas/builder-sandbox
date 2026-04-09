'use client'

import { useDraggable, useDroppable } from '@dnd-kit/core'
import type { Node } from '@repo/composition-domain'
import type { CSSProperties, ReactNode } from 'react'
import { Fragment } from 'react'
import type { MoveTarget } from './ast-mutations'

function PrimitiveGapDrop({
  parentId,
  index,
  disabled,
}: {
  parentId: string
  index: number
  disabled?: boolean
}): ReactNode {
  const { setNodeRef, isOver } = useDroppable({
    id: `gap:p:${parentId}:${index}`,
    disabled,
    data: {
      dndKind: 'gap',
      target: { kind: 'primitive', parentId, index } satisfies MoveTarget,
    },
  })
  return (
    <div
      ref={setNodeRef}
      className={`min-h-2 w-full rounded transition-colors ${isOver ? 'bg-indigo-200/80 dark:bg-indigo-900/60' : 'bg-transparent hover:bg-zinc-100/50 dark:hover:bg-zinc-800/50'}`}
    />
  )
}

function SlotGapDrop({
  componentId,
  slotKey,
  index,
  disabled,
}: {
  componentId: string
  slotKey: string
  index: number
  disabled?: boolean
}): ReactNode {
  const { setNodeRef, isOver } = useDroppable({
    id: `gap:s:${componentId}:${slotKey}:${index}`,
    disabled,
    data: {
      dndKind: 'gap',
      target: { kind: 'slot', componentId, slotKey, index } satisfies MoveTarget,
    },
  })
  return (
    <div
      ref={setNodeRef}
      className={`min-h-2 w-full rounded transition-colors ${isOver ? 'bg-indigo-200/80 dark:bg-indigo-900/60' : 'bg-transparent hover:bg-zinc-100/50 dark:hover:bg-zinc-800/50'}`}
    />
  )
}

function nodeLabel(n: Node): string {
  if (n.kind === 'primitive') {
    return n.primitive
  }
  if (n.kind === 'code-component') {
    return n.componentKey
  }
  return `asset:${n.assetSlug}`
}

type TreeRowProps = {
  node: Node
  depth: number
  selectedId: string
  onSelect: (id: string) => void
  designer: boolean
  expandedIds: ReadonlySet<string>
  onToggleExpand: (id: string) => void
  renderPrimitiveChildren: (parentId: string, children: Node[], depth: number) => ReactNode
  renderSlotChildren: (
    componentId: string,
    slotKey: string,
    children: Node[],
    depth: number,
  ) => ReactNode
}

function TreeRow(props: TreeRowProps): ReactNode {
  const {
    node,
    depth,
    selectedId,
    onSelect,
    designer,
    expandedIds,
    onToggleExpand,
    renderPrimitiveChildren,
    renderSlotChildren,
  } = props

  const hasPrimitiveChildren = node.kind === 'primitive' && (node.children?.length ?? 0) > 0
  const hasSlots =
    node.kind === 'code-component' && node.slots && Object.keys(node.slots).length > 0
  const expandable = Boolean(hasPrimitiveChildren || hasSlots)
  const expanded = expandedIds.has(node.id)

  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: node.id,
    disabled: !designer,
    data: { dndKind: 'treeNode', nodeId: node.id },
  })

  const rowStyle: CSSProperties = {
    opacity: isDragging ? 0.35 : 1,
    paddingLeft: `${depth * 12 + 4}px`,
  }

  return (
    <div ref={setNodeRef} style={rowStyle}>
      <div className="flex items-center gap-1">
        {designer ? (
          <button
            type="button"
            className="cursor-grab touch-none select-none rounded border border-zinc-300 px-1 text-xs text-zinc-500 dark:border-zinc-600"
            aria-label="Drag to reorder or reparent"
            {...listeners}
            {...attributes}
          >
            ⋮⋮
          </button>
        ) : null}
        {expandable ? (
          <button
            type="button"
            className="w-5 shrink-0 text-left text-xs text-zinc-500"
            aria-expanded={expanded}
            onClick={() => onToggleExpand(node.id)}
          >
            {expanded ? '▼' : '▶'}
          </button>
        ) : (
          <span className="w-5 shrink-0" />
        )}
        <button
          type="button"
          className={`min-w-0 flex-1 rounded px-1 py-0.5 text-left text-sm ${
            selectedId === node.id
              ? 'bg-indigo-100 dark:bg-indigo-950'
              : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'
          }`}
          onClick={() => onSelect(node.id)}
        >
          {nodeLabel(node)} <span className="font-mono text-zinc-400">{node.id.slice(0, 6)}</span>
        </button>
      </div>
      {expanded && hasPrimitiveChildren && node.kind === 'primitive' && node.children
        ? renderPrimitiveChildren(node.id, node.children, depth + 1)
        : null}
      {expanded &&
        hasSlots &&
        node.kind === 'code-component' &&
        node.slots &&
        Object.entries(node.slots).map(([slotKey, nodes]) => (
          <div key={slotKey} className="mt-0.5">
            <div
              className="text-xs text-zinc-500"
              style={{ paddingLeft: `${(depth + 1) * 12 + 4}px` }}
            >
              slot: {slotKey}
            </div>
            {renderSlotChildren(node.id, slotKey, nodes, depth + 2)}
          </div>
        ))}
    </div>
  )
}

export type BuilderTreeProps = {
  root: Node
  selectedId: string
  onSelect: (id: string) => void
  designer: boolean
  expandedIds: ReadonlySet<string>
  onToggleExpand: (id: string) => void
}

export function BuilderTree({
  root,
  selectedId,
  onSelect,
  designer,
  expandedIds,
  onToggleExpand,
}: BuilderTreeProps): ReactNode {
  const dndOff = !designer

  const renderSlotChildren = (
    componentId: string,
    slotKey: string,
    children: Node[],
    depth: number,
  ): ReactNode => (
    <div>
      {children.map((ch, i) => (
        <Fragment key={ch.id}>
          <SlotGapDrop componentId={componentId} slotKey={slotKey} index={i} disabled={dndOff} />
          <TreeRow
            node={ch}
            depth={depth}
            selectedId={selectedId}
            onSelect={onSelect}
            designer={designer}
            expandedIds={expandedIds}
            onToggleExpand={onToggleExpand}
            renderPrimitiveChildren={renderPrimitiveChildren}
            renderSlotChildren={renderSlotChildren}
          />
        </Fragment>
      ))}
      <SlotGapDrop
        componentId={componentId}
        slotKey={slotKey}
        index={children.length}
        disabled={dndOff}
      />
    </div>
  )

  const renderPrimitiveChildren = (
    parentId: string,
    children: Node[],
    depth: number,
  ): ReactNode => (
    <div>
      {children.map((ch, i) => (
        <Fragment key={ch.id}>
          <PrimitiveGapDrop parentId={parentId} index={i} disabled={dndOff} />
          <TreeRow
            node={ch}
            depth={depth}
            selectedId={selectedId}
            onSelect={onSelect}
            designer={designer}
            expandedIds={expandedIds}
            onToggleExpand={onToggleExpand}
            renderPrimitiveChildren={renderPrimitiveChildren}
            renderSlotChildren={renderSlotChildren}
          />
        </Fragment>
      ))}
      <PrimitiveGapDrop parentId={parentId} index={children.length} disabled={dndOff} />
    </div>
  )

  if (root.kind !== 'primitive') {
    return <p className="text-sm text-zinc-500">Tree requires a primitive root.</p>
  }

  const children = root.children ?? []

  return (
    <div className="text-zinc-900 dark:text-zinc-100">
      <div
        className="mb-1 flex items-center gap-1 py-0.5 text-sm font-medium"
        style={{ paddingLeft: 4 }}
      >
        <span className="w-5" />
        <span>Document ({root.primitive})</span>
      </div>
      {renderPrimitiveChildren(root.id, children, 0)}
    </div>
  )
}
