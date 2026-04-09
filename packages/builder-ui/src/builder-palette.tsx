'use client'

import { useDraggable } from '@dnd-kit/core'
import type { ReactNode } from 'react'

export function PalettePrimitiveItem({
  primitiveKey,
  label,
  className = '',
}: {
  primitiveKey: string
  label: string
  className?: string
}): ReactNode {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `pal-prim:${primitiveKey}`,
    data: { dndKind: 'palette', paletteKind: 'primitive', key: primitiveKey },
  })
  return (
    <button
      ref={setNodeRef}
      type="button"
      title={`Drag “${label}” into the tree or canvas`}
      className={`touch-manipulation rounded-md bg-zinc-100 px-2 py-1.5 text-left text-sm font-medium text-zinc-800 dark:bg-zinc-800 dark:text-zinc-100 ${isDragging ? 'opacity-50' : ''} ${className}`}
      {...listeners}
      {...attributes}
    >
      {label}
    </button>
  )
}

export function PaletteComponentItem({
  componentKey,
  label,
  className = '',
}: {
  componentKey: string
  label: string
  className?: string
}): ReactNode {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `pal-comp:${componentKey}`,
    data: { dndKind: 'palette', paletteKind: 'component', key: componentKey },
  })
  return (
    <button
      ref={setNodeRef}
      type="button"
      title={`Drag “${label}” into the tree or canvas`}
      className={`touch-manipulation rounded-md bg-indigo-50 px-2 py-1.5 text-left text-sm font-medium text-indigo-950 dark:bg-indigo-950/80 dark:text-indigo-100 ${isDragging ? 'opacity-50' : ''} ${className}`}
      {...listeners}
      {...attributes}
    >
      {label}
    </button>
  )
}

export function PaletteAssetItem({ slug, name }: { slug: string; name: string }): ReactNode {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `pal-asset:${slug}`,
    data: { dndKind: 'palette', paletteKind: 'asset', slug },
  })
  return (
    <button
      ref={setNodeRef}
      type="button"
      title={`Drag asset into the tree or canvas`}
      className={`mb-1.5 flex w-full touch-manipulation rounded-lg border border-zinc-200 bg-white px-3 py-2 text-left text-sm text-zinc-800 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 ${isDragging ? 'opacity-50' : ''}`}
      {...listeners}
      {...attributes}
    >
      {name} <span className="ml-auto font-mono text-xs text-zinc-400">{slug}</span>
    </button>
  )
}
