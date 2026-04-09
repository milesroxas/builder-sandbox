'use client'

import {
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import * as Accordion from '@radix-ui/react-accordion'
import * as Dialog from '@radix-ui/react-dialog'
import * as ScrollArea from '@radix-ui/react-scroll-area'
import * as Slider from '@radix-ui/react-slider'
import * as Tabs from '@radix-ui/react-tabs'
import type { BuilderField } from '@repo/component-registry'
import {
  getComponent,
  getComponentRegistry,
  getPrimitive,
  getPrimitiveRegistry,
  MVP_PRIMITIVE_DEFINITIONS,
} from '@repo/component-registry'
import type { StyleProps } from '@repo/composition-domain'
import {
  BREAKPOINT_KEYS,
  type BuilderAST,
  CURRENT_SCHEMA_VERSION,
  createNodeId,
  type Node,
  type PreviewBreakpointKey,
} from '@repo/composition-domain'
import type { StyleGroup } from '@repo/design-system'
import { colorScale, spacingScale } from '@repo/design-system'
import type { ReactNode } from 'react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Group, Panel, Separator } from 'react-resizable-panels'
import {
  createAssetReferenceStub,
  createCodeComponentStub,
  createPrimitiveStub,
  duplicateNodeById,
  extractSubtreeAst,
  findNodeById,
  insertAtMoveTarget,
  insertRelativeToSelection,
  insertSlotAppend,
  type MoveTarget,
  moveNodeTo,
  removeNodeById,
  updateCodeComponentPropsById,
  updateCodeComponentStyleRegionById,
  updatePrimitiveContentById,
  updatePrimitiveStyleById,
} from './ast-mutations'
import { BuilderCommandPalette } from './builder-command-palette'
import { PaletteAssetItem, PaletteComponentItem, PalettePrimitiveItem } from './builder-palette'
import { BuilderTree } from './builder-tree'
import { canMoveNodeTo, validatePlacement } from './drop-validation'
import { resolveMoveTargetFromIframePointer } from './iframe-drop-target'
import { useCanvasMessages } from './use-canvas-messages'
import { usePreviewBroadcast } from './use-preview-broadcast'
import { useUndoRedo } from './use-undo-redo'

const PREVIEW_WIDTH: Record<PreviewBreakpointKey, number> = {
  base: 1280,
  mobile: 390,
  tablet: 820,
  desktop: 1100,
  wide: 1400,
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

function findNodePath(root: Node, targetId: string, prefix: Node[] = []): Node[] | null {
  const path = [...prefix, root]
  if (root.id === targetId) {
    return path
  }
  if (root.kind === 'primitive' && root.children) {
    for (const ch of root.children) {
      const p = findNodePath(ch, targetId, path)
      if (p) {
        return p
      }
    }
  }
  if (root.kind === 'code-component' && root.slots) {
    for (const nodes of Object.values(root.slots)) {
      for (const ch of nodes) {
        const p = findNodePath(ch, targetId, path)
        if (p) {
          return p
        }
      }
    }
  }
  return null
}

function FieldEditors({
  fields,
  data,
  onChange,
  fieldDisabled,
}: {
  fields: BuilderField[]
  data: Record<string, unknown>
  onChange: (patch: Record<string, unknown>) => void
  fieldDisabled?: (f: BuilderField) => boolean
}): ReactNode {
  return (
    <div className="flex flex-col gap-3">
      {fields.map((f) => {
        const disabled = fieldDisabled?.(f) ?? false
        const v = data[f.key]
        const fid = `builder-field-${f.key}`
        if (f.type === 'string') {
          return (
            <div key={f.key} className="flex flex-col gap-1 text-sm">
              <label htmlFor={fid} className="text-zinc-600 dark:text-zinc-400">
                {f.label}
              </label>
              {f.multiline ? (
                <textarea
                  id={fid}
                  className="rounded border border-zinc-300 bg-white px-2 py-1 text-zinc-900 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100"
                  rows={4}
                  value={typeof v === 'string' ? v : ''}
                  disabled={disabled}
                  onChange={(e) => onChange({ [f.key]: e.target.value })}
                />
              ) : (
                <input
                  id={fid}
                  type="text"
                  className="rounded border border-zinc-300 bg-white px-2 py-1 text-zinc-900 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100"
                  value={typeof v === 'string' ? v : ''}
                  disabled={disabled}
                  onChange={(e) => onChange({ [f.key]: e.target.value })}
                />
              )}
            </div>
          )
        }
        if (f.type === 'number') {
          return (
            <div key={f.key} className="flex flex-col gap-1 text-sm">
              <label htmlFor={fid} className="text-zinc-600 dark:text-zinc-400">
                {f.label}
              </label>
              <input
                id={fid}
                type="number"
                min={f.min}
                max={f.max}
                className="rounded border border-zinc-300 bg-white px-2 py-1 text-zinc-900 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100"
                value={typeof v === 'number' ? v : Number(v ?? '') || ''}
                disabled={disabled}
                onChange={(e) => onChange({ [f.key]: Number(e.target.value) })}
              />
            </div>
          )
        }
        if (f.type === 'boolean') {
          return (
            <label key={f.key} className="flex items-center gap-2 text-sm" htmlFor={fid}>
              <input
                id={fid}
                type="checkbox"
                checked={Boolean(v)}
                disabled={disabled}
                onChange={(e) => onChange({ [f.key]: e.target.checked })}
              />
              {f.label}
            </label>
          )
        }
        if (f.type === 'enum') {
          return (
            <div key={f.key} className="flex flex-col gap-1 text-sm">
              <label htmlFor={fid} className="text-zinc-600 dark:text-zinc-400">
                {f.label}
              </label>
              <select
                id={fid}
                className="rounded border border-zinc-300 bg-white px-2 py-1 text-zinc-900 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100"
                value={typeof v === 'string' ? v : f.options[0]}
                disabled={disabled}
                onChange={(e) => onChange({ [f.key]: e.target.value })}
              >
                {f.options.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
          )
        }
        return (
          <p key={f.key} className="text-xs text-zinc-500">
            {f.label} ({f.type}) — not editable in this workspace
          </p>
        )
      })}
    </div>
  )
}

function StyleGroupControls({
  group,
  style,
  breakpoint,
  onPatch,
  disabled,
}: {
  group: StyleGroup
  style: StyleProps | undefined
  breakpoint: PreviewBreakpointKey
  onPatch: (patch: Partial<StyleProps>) => void
  disabled?: boolean
}): ReactNode {
  const r = <T extends string | number>(val: T) =>
    ({ [breakpoint]: val }) as Record<PreviewBreakpointKey, T>
  const rb = (val: boolean) => ({ [breakpoint]: val }) as Record<PreviewBreakpointKey, boolean>

  if (group === 'layout') {
    const layout = style?.layout ?? {}
    return (
      <div className="flex flex-col gap-2">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-zinc-500">display</span>
          <select
            className="rounded border border-zinc-300 bg-white px-2 py-1 dark:border-zinc-600 dark:bg-zinc-900"
            disabled={disabled}
            value={(layout.display as Record<string, string> | undefined)?.[breakpoint] ?? ''}
            onChange={(e) => {
              const val = e.target.value
              onPatch({
                layout: {
                  display: val ? r(val) : undefined,
                },
              } as Partial<StyleProps>)
            }}
          >
            <option value="">—</option>
            {(['block', 'flex', 'grid', 'inline-flex', 'none'] as const).map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-zinc-500">direction (flex)</span>
          <select
            className="rounded border border-zinc-300 bg-white px-2 py-1 dark:border-zinc-600 dark:bg-zinc-900"
            disabled={disabled}
            value={(layout.direction as Record<string, string> | undefined)?.[breakpoint] ?? ''}
            onChange={(e) => {
              const val = e.target.value
              onPatch({ layout: { direction: val ? r(val) : undefined } } as Partial<StyleProps>)
            }}
          >
            <option value="">—</option>
            {(['row', 'column', 'row-reverse', 'column-reverse'] as const).map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-zinc-500">gap (spacing token)</span>
          <select
            className="rounded border border-zinc-300 bg-white px-2 py-1 dark:border-zinc-600 dark:bg-zinc-900"
            disabled={disabled}
            value={(layout.gap as Record<string, string> | undefined)?.[breakpoint] ?? ''}
            onChange={(e) => {
              const val = e.target.value
              onPatch({
                layout: { gap: val ? r(val as keyof typeof spacingScale & string) : undefined },
              } as Partial<StyleProps>)
            }}
          >
            <option value="">—</option>
            {Object.keys(spacingScale).map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </label>
      </div>
    )
  }

  if (group === 'space') {
    const space = style?.space ?? {}
    return (
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-zinc-500">padding top</span>
        <select
          className="rounded border border-zinc-300 bg-white px-2 py-1 dark:border-zinc-600 dark:bg-zinc-900"
          disabled={disabled}
          value={(space.paddingTop as Record<string, string> | undefined)?.[breakpoint] ?? ''}
          onChange={(e) => {
            const val = e.target.value
            onPatch({
              space: { paddingTop: val ? r(val as keyof typeof spacingScale & string) : undefined },
            } as Partial<StyleProps>)
          }}
        >
          <option value="">—</option>
          {Object.keys(spacingScale).map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
      </label>
    )
  }

  if (group === 'typography') {
    const typography = style?.typography ?? {}
    return (
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-zinc-500">text color (scale)</span>
        <select
          className="rounded border border-zinc-300 bg-white px-2 py-1 dark:border-zinc-600 dark:bg-zinc-900"
          disabled={disabled}
          value={(typography.textColor as Record<string, string> | undefined)?.[breakpoint] ?? ''}
          onChange={(e) => {
            const val = e.target.value
            onPatch({
              typography: {
                textColor: val ? r(val as keyof typeof colorScale & string) : undefined,
              },
            } as Partial<StyleProps>)
          }}
        >
          <option value="">—</option>
          {Object.keys(colorScale).map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
      </label>
    )
  }

  if (group === 'surface') {
    const surface = style?.surface ?? {}
    const opVal = (surface.opacity as Record<string, number> | undefined)?.[breakpoint] ?? 1
    return (
      <div className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-zinc-500">background (scale)</span>
          <select
            className="rounded border border-zinc-300 bg-white px-2 py-1 dark:border-zinc-600 dark:bg-zinc-900"
            disabled={disabled}
            value={(surface.background as Record<string, string> | undefined)?.[breakpoint] ?? ''}
            onChange={(e) => {
              const val = e.target.value
              onPatch({
                surface: {
                  background: val ? r(val as keyof typeof colorScale & string) : undefined,
                },
              } as Partial<StyleProps>)
            }}
          >
            <option value="">—</option>
            {Object.keys(colorScale).map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-col gap-2 text-sm">
          <span className="text-zinc-500">opacity ({Math.round(opVal * 100)}%)</span>
          <Slider.Root
            className="relative flex h-5 w-full touch-none select-none items-center disabled:opacity-40"
            value={[opVal]}
            max={1}
            step={0.05}
            disabled={disabled}
            onValueChange={(v) => {
              const n = v[0] ?? 1
              onPatch({
                surface: { opacity: { [breakpoint]: n } as Record<PreviewBreakpointKey, number> },
              } as Partial<StyleProps>)
            }}
          >
            <Slider.Track className="relative h-1.5 grow rounded-full bg-zinc-200 dark:bg-zinc-700">
              <Slider.Range className="absolute h-full rounded-full bg-indigo-500" />
            </Slider.Track>
            <Slider.Thumb
              className="block size-4 rounded-full border-2 border-indigo-600 bg-white dark:bg-zinc-900"
              aria-label="Opacity"
            />
          </Slider.Root>
        </div>
      </div>
    )
  }

  if (group === 'grid') {
    const grid = style?.grid ?? {}
    return (
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-zinc-500">columns (grid template)</span>
        <input
          type="text"
          className="rounded border border-zinc-300 bg-white px-2 py-1 dark:border-zinc-600 dark:bg-zinc-900"
          disabled={disabled}
          placeholder="e.g. 1fr 1fr"
          value={(grid.columns as Record<string, string> | undefined)?.[breakpoint] ?? ''}
          onChange={(e) => {
            const val = e.target.value
            onPatch({ grid: { columns: val ? r(val) : undefined } } as Partial<StyleProps>)
          }}
        />
      </label>
    )
  }

  if (group === 'size') {
    const size = style?.size ?? {}
    return (
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-zinc-500">width</span>
        <select
          className="rounded border border-zinc-300 bg-white px-2 py-1 dark:border-zinc-600 dark:bg-zinc-900"
          disabled={disabled}
          value={(size.width as Record<string, string> | undefined)?.[breakpoint] ?? ''}
          onChange={(e) => {
            const val = e.target.value
            onPatch({
              size: { width: val ? r(val) : undefined },
            } as Partial<StyleProps>)
          }}
        >
          <option value="">—</option>
          <option value="auto">auto</option>
          <option value="full">full</option>
          <option value="fit">fit</option>
          {Object.keys(spacingScale).map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
      </label>
    )
  }

  if (group === 'visibility') {
    const vis = style?.visibility ?? {}
    return (
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          disabled={disabled}
          checked={Boolean((vis.hidden as Record<string, boolean> | undefined)?.[breakpoint])}
          onChange={(e) =>
            onPatch({ visibility: { hidden: rb(e.target.checked) } } as Partial<StyleProps>)
          }
        />
        hidden
      </label>
    )
  }

  return null
}

export type BuilderWorkspaceProps = {
  initialAst?: BuilderAST
  previewSrc?: string
  mode?: 'designer' | 'content'
  pageId?: number
  pageTitle?: string
  /** e.g. /api/pages?depth=0&limit=40 — enables page navigation in Cmd+K */
  pagesFetchUrl?: string
  /** Open admin visual builder for a page id */
  visualBuilderPath?: (pageId: string | number) => string
}

export function BuilderWorkspace({
  initialAst,
  previewSrc = '/builder-preview',
  mode = 'designer',
  pageId,
  pageTitle,
  pagesFetchUrl,
  visualBuilderPath,
}: BuilderWorkspaceProps): ReactNode {
  const [baseline] = useState<BuilderAST>(() => {
    if (initialAst) {
      return initialAst
    }
    return {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      rootNode: {
        id: createNodeId(),
        kind: 'primitive',
        primitive: 'stack',
        children: [],
      },
    }
  })

  const { present, pushPresent, undo, redo, canUndo, canRedo } = useUndoRedo(baseline)
  const [selectedId, setSelectedId] = useState<string>(() => baseline.rootNode.id)
  const [breakpoint, setBreakpoint] = useState<PreviewBreakpointKey>('base')
  const [canvasOverlayRect, setCanvasOverlayRect] = useState<{
    top: number
    left: number
    width: number
    height: number
  } | null>(null)
  const [lastSavedJson, setLastSavedJson] = useState(() => JSON.stringify(baseline))
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'error'>('idle')
  const iframeRef = useRef<HTMLIFrameElement>(null)
  usePreviewBroadcast(present, selectedId, iframeRef)

  const dirty = JSON.stringify(present) !== lastSavedJson

  const selectInTree = useCallback((id: string) => {
    setSelectedId(id)
    setCanvasOverlayRect(null)
  }, [])

  useCanvasMessages(iframeRef, {
    onCanvasClick: ({ nodeId, rect }) => {
      setSelectedId(nodeId)
      setCanvasOverlayRect(rect)
    },
  })

  const saveToPage = useCallback(async () => {
    if (pageId === undefined) {
      return
    }
    setSaveStatus('saving')
    try {
      const res = await fetch('/api/builder-composition', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pageId, ast: present }),
      })
      if (!res.ok) {
        setSaveStatus('error')
        return
      }
      setLastSavedJson(JSON.stringify(present))
      setSaveStatus('idle')
    } catch {
      setSaveStatus('error')
    }
  }, [pageId, present])

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 's') {
        return
      }
      if (pageId === undefined) {
        return
      }
      e.preventDefault()
      void saveToPage()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pageId, saveToPage])

  const breadcrumbPath = useMemo(
    () => findNodePath(present.rootNode, selectedId),
    [present, selectedId],
  )

  const pushAst = useCallback(
    (next: BuilderAST) => {
      pushPresent(next)
    },
    [pushPresent],
  )

  const selected = findNodeById(present.rootNode, selectedId)

  const applyContentPatch = useCallback(
    (patch: Record<string, unknown>) => {
      if (!selected) {
        return
      }
      if (selected.kind === 'primitive') {
        pushAst(updatePrimitiveContentById(present, selected.id, patch))
      } else if (selected.kind === 'code-component') {
        pushAst(updateCodeComponentPropsById(present, selected.id, patch))
      }
    },
    [present, pushAst, selected],
  )

  const applyStylePatch = useCallback(
    (patch: Partial<StyleProps>) => {
      if (!selected || selected.kind !== 'primitive') {
        return
      }
      pushAst(updatePrimitiveStyleById(present, selected.id, patch))
    },
    [present, pushAst, selected],
  )

  const applyStyleRegionPatch = useCallback(
    (regionKey: string, patch: Partial<StyleProps>) => {
      if (!selected || selected.kind !== 'code-component') {
        return
      }
      pushAst(updateCodeComponentStyleRegionById(present, selected.id, regionKey, patch))
    },
    [present, pushAst, selected],
  )

  const primitives = useMemo(() => {
    getPrimitiveRegistry()
    return [...MVP_PRIMITIVE_DEFINITIONS].sort((a, b) => a.label.localeCompare(b.label))
  }, [])

  const components = useMemo(() => {
    const reg = getComponentRegistry()
    return [...reg.values()].sort((a, b) => a.label.localeCompare(b.label))
  }, [])

  const designer = mode === 'designer'
  const contentFieldLocked = useCallback(
    (f: BuilderField) =>
      !designer && f.type !== 'string' && f.type !== 'richtext' && f.type !== 'number',
    [designer],
  )

  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set([baseline.rootNode.id]))
  const toggleExpand = useCallback((id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }, [])

  const [assets, setAssets] = useState<{ slug: string; name: string }[]>([])
  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const res = await fetch('/api/builder-assets?depth=0&limit=100', {
          credentials: 'include',
        })
        if (!res.ok || cancelled) {
          return
        }
        const json: unknown = await res.json()
        if (!json || typeof json !== 'object' || !('docs' in json)) {
          return
        }
        const docs = (json as { docs: unknown }).docs
        if (!Array.isArray(docs)) {
          return
        }
        const list = docs
          .map((d: Record<string, unknown>) => ({
            slug: String(d.slug ?? ''),
            name: String(d.name ?? d.slug ?? ''),
          }))
          .filter((a) => a.slug.length > 0)
        if (!cancelled) {
          setAssets(list)
        }
      } catch {
        /* ignore */
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const [commandOpen, setCommandOpen] = useState(false)
  const [saveAssetOpen, setSaveAssetOpen] = useState(false)
  const [saveAssetName, setSaveAssetName] = useState('')
  const [saveAssetSlug, setSaveAssetSlug] = useState('')
  const [saveAssetErr, setSaveAssetErr] = useState<string | null>(null)
  const [saveAssetBusy, setSaveAssetBusy] = useState(false)
  const [dragOverlayLabel, setDragOverlayLabel] = useState<string | null>(null)
  /** While true, preview iframe ignores pointer events so drag coordinates stay on the parent (canvas drops work). */
  const [dragFromPaletteOrTree, setDragFromPaletteOrTree] = useState(false)
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null)
  const presentRef = useRef(present)
  presentRef.current = present

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  const onDragStart = useCallback((e: DragStartEvent) => {
    const track = (ev: PointerEvent): void => {
      lastPointerRef.current = { x: ev.clientX, y: ev.clientY }
    }
    window.addEventListener('pointermove', track)
    const stop = (): void => {
      window.removeEventListener('pointermove', track)
      window.removeEventListener('pointerup', stop)
      window.removeEventListener('pointercancel', stop)
    }
    window.addEventListener('pointerup', stop)
    window.addEventListener('pointercancel', stop)

    const a = e.active.data.current as Record<string, unknown> | undefined
    if (a?.dndKind === 'palette' || a?.dndKind === 'treeNode') {
      setDragFromPaletteOrTree(true)
    }
    const astNow = presentRef.current
    if (a?.dndKind === 'palette') {
      if (a.paletteKind === 'primitive') {
        setDragOverlayLabel(`Add ${String(a.key)}`)
      } else if (a.paletteKind === 'component') {
        setDragOverlayLabel(`Add ${String(a.key)}`)
      } else if (a.paletteKind === 'asset') {
        setDragOverlayLabel(`Asset ${String(a.slug)}`)
      }
    } else if (a?.dndKind === 'treeNode') {
      const n = findNodeById(astNow.rootNode, String(e.active.id))
      setDragOverlayLabel(n ? nodeLabel(n) : 'Node')
    } else {
      setDragOverlayLabel(null)
    }
  }, [])

  const onDragCancel = useCallback(() => {
    setDragOverlayLabel(null)
    setDragFromPaletteOrTree(false)
  }, [])

  const onDragEnd = useCallback(
    (event: DragEndEvent) => {
      setDragOverlayLabel(null)
      setDragFromPaletteOrTree(false)
      const { active, over } = event
      let target = over?.data?.current?.target as MoveTarget | undefined
      if (!target && lastPointerRef.current && iframeRef.current) {
        const { x, y } = lastPointerRef.current
        target = resolveMoveTargetFromIframePointer(iframeRef.current, x, y, present) ?? undefined
      }
      if (!target) {
        return
      }

      const a = active.data.current as Record<string, unknown> | undefined
      if (!a?.dndKind) {
        return
      }

      if (a.dndKind === 'palette') {
        if (a.paletteKind === 'primitive' && typeof a.key === 'string') {
          try {
            const stub = createPrimitiveStub(a.key)
            if (!validatePlacement(present, stub, target)) {
              return
            }
            pushAst(insertAtMoveTarget(present, stub, target))
          } catch {
            return
          }
        } else if (a.paletteKind === 'component' && typeof a.key === 'string') {
          try {
            const stub = createCodeComponentStub(a.key)
            if (!validatePlacement(present, stub, target)) {
              return
            }
            pushAst(insertAtMoveTarget(present, stub, target))
          } catch {
            return
          }
        } else if (a.paletteKind === 'asset' && typeof a.slug === 'string') {
          try {
            const stub = createAssetReferenceStub(a.slug)
            if (!validatePlacement(present, stub, target)) {
              return
            }
            pushAst(insertAtMoveTarget(present, stub, target))
          } catch {
            return
          }
        }
        return
      }

      if (a.dndKind === 'treeNode' && typeof a.nodeId === 'string') {
        if (!canMoveNodeTo(present, a.nodeId, target)) {
          return
        }
        try {
          pushAst(moveNodeTo(present, a.nodeId, target))
        } catch {
          /* invalid move */
        }
      }
    },
    [present, pushAst],
  )

  const runDeleteSelected = useCallback(() => {
    if (selectedId === present.rootNode.id || !designer) {
      return
    }
    pushAst(removeNodeById(present, selectedId))
    selectInTree(present.rootNode.id)
  }, [designer, present, pushAst, selectInTree, selectedId])

  const runDuplicateSelected = useCallback(() => {
    if (selectedId === present.rootNode.id || !designer) {
      return
    }
    try {
      const next = duplicateNodeById(present, selectedId)
      pushAst(next)
    } catch {
      /* noop */
    }
  }, [designer, present, pushAst, selectedId])

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase()
      const typing =
        tag === 'input' || tag === 'textarea' || (e.target as HTMLElement).isContentEditable
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCommandOpen((o) => !o)
        return
      }
      if (e.key === 'Escape') {
        if (commandOpen) {
          setCommandOpen(false)
          return
        }
        selectInTree(present.rootNode.id)
        return
      }
      if (typing) {
        return
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault()
        runDuplicateSelected()
        return
      }
      if (designer && (e.key === 'Backspace' || e.key === 'Delete')) {
        e.preventDefault()
        runDeleteSelected()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [
    commandOpen,
    designer,
    present.rootNode.id,
    runDeleteSelected,
    runDuplicateSelected,
    selectInTree,
  ])

  const submitSaveAsset = useCallback(async () => {
    if (!designer || !saveAssetName.trim() || !saveAssetSlug.trim()) {
      setSaveAssetErr('Name and slug required')
      return
    }
    setSaveAssetBusy(true)
    setSaveAssetErr(null)
    try {
      let sub: BuilderAST
      try {
        sub = extractSubtreeAst(present, selectedId)
      } catch {
        setSaveAssetErr('Could not read selection')
        setSaveAssetBusy(false)
        return
      }
      const res = await fetch('/api/builder-save-asset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name: saveAssetName.trim(),
          slug: saveAssetSlug.trim(),
          ast: sub,
        }),
      })
      if (!res.ok) {
        setSaveAssetErr('Save failed')
        setSaveAssetBusy(false)
        return
      }
      setSaveAssetOpen(false)
      setSaveAssetName('')
      setSaveAssetSlug('')
      const r = await fetch('/api/builder-assets?depth=0&limit=100', { credentials: 'include' })
      if (r.ok) {
        const json: unknown = await r.json()
        if (json && typeof json === 'object' && 'docs' in json) {
          const docs = (json as { docs: Record<string, unknown>[] }).docs
          if (Array.isArray(docs)) {
            setAssets(
              docs
                .map((d) => ({
                  slug: String(d.slug ?? ''),
                  name: String(d.name ?? d.slug ?? ''),
                }))
                .filter((x) => x.slug.length > 0),
            )
          }
        }
      }
    } catch {
      setSaveAssetErr('Save failed')
    }
    setSaveAssetBusy(false)
  }, [designer, present, saveAssetName, saveAssetSlug, selectedId])

  return (
    <DndContext
      sensors={sensors}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={onDragCancel}
    >
      <div className="flex min-h-[calc(100dvh-4rem)] flex-1 flex-col gap-0 text-zinc-900 dark:text-zinc-100">
        <header className="mb-3 flex shrink-0 flex-col gap-3 border-b border-zinc-200 pb-3 dark:border-zinc-700">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="text-base font-semibold tracking-tight">Builder</span>
              {pageTitle ? (
                <span className="max-w-[min(100%,28rem)] truncate text-sm text-zinc-500">
                  {pageTitle}
                  {pageId !== undefined ? (
                    <span className="ml-1.5 font-mono text-xs text-zinc-400">#{pageId}</span>
                  ) : null}
                </span>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {pageId !== undefined ? (
                <>
                  <button
                    type="button"
                    className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium shadow-sm transition hover:bg-zinc-50 disabled:opacity-40 dark:border-zinc-600 dark:bg-zinc-900 dark:hover:bg-zinc-800"
                    disabled={!dirty || saveStatus === 'saving'}
                    onClick={() => void saveToPage()}
                  >
                    {saveStatus === 'saving' ? 'Saving…' : 'Save'}
                  </button>
                  {dirty ? (
                    <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                      Unsaved
                    </span>
                  ) : (
                    <span className="text-xs text-zinc-500">Saved</span>
                  )}
                  {saveStatus === 'error' ? (
                    <span className="text-xs font-medium text-red-600 dark:text-red-400">
                      Save failed
                    </span>
                  ) : null}
                </>
              ) : null}
              <button
                type="button"
                className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm shadow-sm disabled:opacity-40 dark:border-zinc-600 dark:bg-zinc-900"
                disabled={!canUndo}
                onClick={() => undo()}
              >
                Undo
              </button>
              <button
                type="button"
                className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm shadow-sm disabled:opacity-40 dark:border-zinc-600 dark:bg-zinc-900"
                disabled={!canRedo}
                onClick={() => redo()}
              >
                Redo
              </button>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              Viewport
            </span>
            <div className="flex flex-wrap gap-1">
              {BREAKPOINT_KEYS.map((k) => (
                <button
                  key={k}
                  type="button"
                  className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition ${
                    breakpoint === k
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'border border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200'
                  }`}
                  onClick={() => setBreakpoint(k)}
                >
                  {k}
                </button>
              ))}
            </div>
            <span className="text-xs tabular-nums text-zinc-400">
              {PREVIEW_WIDTH[breakpoint]}px wide
            </span>
            <button
              type="button"
              className="ml-auto rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium shadow-sm dark:border-zinc-600 dark:bg-zinc-900"
              onClick={() => setCommandOpen(true)}
            >
              Quick find <span className="text-zinc-400">⌘K</span>
            </button>
            {designer ? (
              <button
                type="button"
                className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium shadow-sm dark:border-zinc-600 dark:bg-zinc-900"
                onClick={() => {
                  setSaveAssetErr(null)
                  setSaveAssetOpen(true)
                }}
              >
                Save as asset…
              </button>
            ) : null}
          </div>
        </header>

        <Group
          orientation="horizontal"
          className="min-h-0 w-full min-w-0 flex-1 gap-0 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-700 dark:bg-zinc-950"
        >
          <Panel defaultSize={24} minSize={14} className="min-w-0">
            <div className="flex h-full min-h-[min(100dvh,720px)] flex-col gap-4 p-4">
              <section className="flex min-h-[8rem] flex-1 flex-col gap-2 overflow-hidden">
                <h2 className="shrink-0 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                  Layers
                </h2>
                <ScrollArea.Root className="min-h-0 flex-1 rounded-lg border border-zinc-200 dark:border-zinc-700">
                  <ScrollArea.Viewport className="size-full p-2">
                    <BuilderTree
                      root={present.rootNode}
                      selectedId={selectedId}
                      onSelect={selectInTree}
                      designer={designer}
                      expandedIds={expandedIds}
                      onToggleExpand={toggleExpand}
                    />
                  </ScrollArea.Viewport>
                  <ScrollArea.Scrollbar
                    className="flex touch-none select-none p-0.5 data-[orientation=vertical]:w-2"
                    orientation="vertical"
                  >
                    <ScrollArea.Thumb className="relative flex-1 rounded-full bg-zinc-300 dark:bg-zinc-600" />
                  </ScrollArea.Scrollbar>
                </ScrollArea.Root>
              </section>
              <button
                type="button"
                className="shrink-0 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-800 disabled:opacity-40 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
                disabled={selectedId === present.rootNode.id || !designer}
                onClick={runDeleteSelected}
              >
                Remove selected
              </button>
              {designer && (
                <section className="flex min-h-[12rem] flex-1 flex-col gap-2 overflow-hidden border-t border-zinc-200 pt-4 dark:border-zinc-700">
                  <Tabs.Root defaultValue="add" className="flex min-h-0 flex-1 flex-col gap-2">
                    <Tabs.List className="flex shrink-0 gap-1 rounded-lg bg-zinc-100 p-1 dark:bg-zinc-800">
                      <Tabs.Trigger
                        value="add"
                        className="rounded-md px-3 py-1.5 text-xs font-medium text-zinc-600 data-[state=active]:bg-white data-[state=active]:text-zinc-900 data-[state=active]:shadow-sm dark:text-zinc-400 dark:data-[state=active]:bg-zinc-950 dark:data-[state=active]:text-zinc-100"
                      >
                        Library
                      </Tabs.Trigger>
                      <Tabs.Trigger
                        value="assets"
                        className="rounded-md px-3 py-1.5 text-xs font-medium text-zinc-600 data-[state=active]:bg-white data-[state=active]:text-zinc-900 data-[state=active]:shadow-sm dark:text-zinc-400 dark:data-[state=active]:bg-zinc-950 dark:data-[state=active]:text-zinc-100"
                      >
                        Assets
                      </Tabs.Trigger>
                    </Tabs.List>
                    <Tabs.Content
                      value="add"
                      className="min-h-0 flex-1 overflow-y-auto pr-1 text-sm focus:outline-none"
                    >
                      <p className="mb-4 text-xs leading-relaxed text-zinc-500">
                        Drag into layer gaps or onto the canvas. While dragging, the preview passes
                        pointer events to the builder so drops hit the node under your cursor. Use +
                        to insert after the selection.
                      </p>
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                        Primitives
                      </p>
                      <div className="mb-6 grid grid-cols-1 gap-2">
                        {primitives.map((p) => (
                          <div
                            key={p.primitiveKey}
                            className="flex min-h-10 items-stretch overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-900/80"
                          >
                            <PalettePrimitiveItem
                              primitiveKey={p.primitiveKey}
                              label={p.label}
                              className="min-w-0 flex-1 rounded-none border-0 bg-transparent py-2 pr-2 pl-3"
                            />
                            <button
                              type="button"
                              title="Insert after selection"
                              className="flex w-10 shrink-0 items-center justify-center border-l border-zinc-200 bg-white text-base font-medium text-zinc-500 transition hover:bg-zinc-100 dark:border-zinc-600 dark:bg-zinc-950 dark:hover:bg-zinc-800"
                              onClick={() => {
                                const stub = createPrimitiveStub(p.primitiveKey)
                                pushAst(insertRelativeToSelection(present, selectedId, stub))
                              }}
                            >
                              +
                            </button>
                          </div>
                        ))}
                      </div>
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                        Components
                      </p>
                      <div className="grid grid-cols-1 gap-2">
                        {components.map((c) => (
                          <div
                            key={c.key}
                            className="flex min-h-10 items-stretch overflow-hidden rounded-lg border border-indigo-200/60 bg-indigo-50/50 dark:border-indigo-900/50 dark:bg-indigo-950/30"
                          >
                            <PaletteComponentItem
                              componentKey={c.key}
                              label={c.label}
                              className="min-w-0 flex-1 rounded-none border-0 bg-transparent py-2 pr-2 pl-3"
                            />
                            <button
                              type="button"
                              title="Insert after selection"
                              className="flex w-10 shrink-0 items-center justify-center border-l border-indigo-200/60 bg-white text-base font-medium text-indigo-700 transition hover:bg-indigo-50 dark:border-indigo-900/50 dark:bg-indigo-950 dark:text-indigo-200 dark:hover:bg-indigo-900/80"
                              onClick={() => {
                                const stub = createCodeComponentStub(c.key)
                                pushAst(insertRelativeToSelection(present, selectedId, stub))
                              }}
                            >
                              +
                            </button>
                          </div>
                        ))}
                      </div>
                      {selected?.kind === 'code-component' && selected.slots ? (
                        <div className="mt-6 space-y-2 border-t border-zinc-200 pt-4 dark:border-zinc-700">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                            Append to slot
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {Object.keys(selected.slots).map((sk) => (
                              <button
                                key={sk}
                                type="button"
                                className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium dark:border-zinc-600 dark:bg-zinc-900"
                                onClick={() => {
                                  const stub = createPrimitiveStub('text')
                                  pushAst(insertSlotAppend(present, selected.id, sk, stub))
                                }}
                              >
                                + text → {sk}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </Tabs.Content>
                    <Tabs.Content
                      value="assets"
                      className="min-h-0 flex-1 overflow-y-auto focus:outline-none"
                    >
                      <p className="mb-4 text-xs leading-relaxed text-zinc-500">
                        Drag into the tree or canvas. Drops target the node under your pointer.
                      </p>
                      {assets.length === 0 ? (
                        <p className="text-sm text-zinc-500">No assets yet.</p>
                      ) : (
                        assets.map((a) => (
                          <PaletteAssetItem key={a.slug} slug={a.slug} name={a.name} />
                        ))
                      )}
                    </Tabs.Content>
                  </Tabs.Root>
                </section>
              )}
            </div>
          </Panel>

          <Separator className="w-1 shrink-0 cursor-col-resize bg-zinc-200 hover:bg-indigo-300/50 dark:bg-zinc-700 dark:hover:bg-indigo-500/40" />

          <Panel defaultSize={52} minSize={30} className="min-w-0">
            <div className="flex h-full min-h-[min(100dvh,720px)] min-w-0 flex-col gap-3 p-4">
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
                {breadcrumbPath && breadcrumbPath.length > 0 ? (
                  <nav className="flex min-w-0 flex-wrap items-center gap-y-1 text-xs text-zinc-600 dark:text-zinc-400">
                    {breadcrumbPath.map((n, i) => (
                      <span key={n.id} className="flex items-center gap-1">
                        {i > 0 ? (
                          <span className="px-0.5 text-zinc-300 dark:text-zinc-600">/</span>
                        ) : null}
                        <button
                          type="button"
                          className={`max-w-[10rem] truncate rounded px-1 py-0.5 ${
                            n.id === selectedId
                              ? 'bg-indigo-100 font-medium text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200'
                              : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'
                          }`}
                          onClick={() => selectInTree(n.id)}
                        >
                          {nodeLabel(n)}
                        </button>
                      </span>
                    ))}
                  </nav>
                ) : (
                  <span />
                )}
                <div className="flex items-center gap-2">
                  <h2 className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                    Canvas
                  </h2>
                  {dragFromPaletteOrTree ? (
                    <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-medium text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200">
                      Drop on a node in the preview
                    </span>
                  ) : null}
                </div>
              </div>
              <div
                className="relative min-h-0 flex-1 overflow-hidden rounded-xl border border-zinc-200 bg-[radial-gradient(circle_at_1px_1px,_rgb(228_228_231/0.45)_1px,_transparent_0)] bg-[length:24px_24px] dark:border-zinc-700 dark:bg-zinc-950 dark:bg-[radial-gradient(circle_at_1px_1px,_rgb(63_63_70/0.35)_1px,_transparent_0)]"
                style={{ minHeight: 'min(70dvh, 56rem)' }}
              >
                {canvasOverlayRect ? (
                  <div
                    className="pointer-events-none fixed z-[100] rounded-md border-2 border-indigo-500 shadow-[0_0_0_1px_rgba(99,102,241,0.3)]"
                    style={{
                      top: canvasOverlayRect.top,
                      left: canvasOverlayRect.left,
                      width: canvasOverlayRect.width,
                      height: canvasOverlayRect.height,
                    }}
                    aria-hidden
                  />
                ) : null}
                <div className="flex size-full items-start justify-center overflow-auto p-6">
                  <iframe
                    ref={iframeRef}
                    title="Builder preview"
                    src={previewSrc}
                    className={`rounded-xl bg-white shadow-xl ring-1 ring-zinc-200/80 dark:bg-zinc-900 dark:ring-zinc-700 ${dragFromPaletteOrTree ? 'pointer-events-none select-none' : ''}`}
                    style={{
                      width: PREVIEW_WIDTH[breakpoint],
                      maxWidth: '100%',
                      minHeight: 'min(75dvh, 52rem)',
                      height: 'auto',
                    }}
                  />
                </div>
              </div>
            </div>
          </Panel>

          <Separator className="w-1 shrink-0 cursor-col-resize bg-zinc-200 hover:bg-indigo-300/50 dark:bg-zinc-700 dark:hover:bg-indigo-500/40" />

          <Panel defaultSize={24} minSize={14} className="min-w-0">
            <div className="h-full min-h-[min(100dvh,720px)] space-y-2 overflow-auto p-4">
              <div>
                <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                  Inspector
                </h2>
                {!selected && <p className="text-sm text-zinc-500">Nothing selected</p>}
                {selected?.kind === 'primitive' && (
                  <Tabs.Root defaultValue="content">
                    <Tabs.List className="mb-2 flex flex-wrap gap-1 border-b border-zinc-200 pb-1 dark:border-zinc-700">
                      <Tabs.Trigger
                        value="content"
                        className="rounded px-2 py-0.5 text-xs data-[state=active]:bg-indigo-100 data-[state=active]:dark:bg-indigo-950"
                      >
                        Content
                      </Tabs.Trigger>
                      {designer ? (
                        <Tabs.Trigger
                          value="style"
                          className="rounded px-2 py-0.5 text-xs data-[state=active]:bg-indigo-100 data-[state=active]:dark:bg-indigo-950"
                        >
                          Style
                        </Tabs.Trigger>
                      ) : null}
                    </Tabs.List>
                    <Tabs.Content value="content">
                      <p className="mb-2 text-sm text-zinc-600 dark:text-zinc-400">
                        Primitive: {selected.primitive}
                      </p>
                      {selected.content !== undefined ||
                      getPrimitive(selected.primitive)?.contentSchema?.length ? (
                        <FieldEditors
                          fields={getPrimitive(selected.primitive)?.contentSchema ?? []}
                          data={selected.content ?? {}}
                          onChange={applyContentPatch}
                          fieldDisabled={contentFieldLocked}
                        />
                      ) : (
                        <p className="text-xs text-zinc-500">No content fields</p>
                      )}
                    </Tabs.Content>
                    {designer ? (
                      <Tabs.Content value="style">
                        <Accordion.Root type="multiple" className="space-y-1">
                          {getPrimitive(selected.primitive)?.styleContract?.allowedGroups.map(
                            (g) => (
                              <Accordion.Item
                                key={g}
                                value={g}
                                className="overflow-hidden rounded border border-zinc-200 dark:border-zinc-700"
                              >
                                <Accordion.Header>
                                  <Accordion.Trigger className="flex w-full items-center justify-between bg-zinc-50 px-2 py-2 text-left text-xs font-medium capitalize text-zinc-700 dark:bg-zinc-900 dark:text-zinc-200">
                                    {g}
                                    <span className="text-zinc-400">▾</span>
                                  </Accordion.Trigger>
                                </Accordion.Header>
                                <Accordion.Content className="border-t border-zinc-200 bg-white px-2 py-2 dark:border-zinc-700 dark:bg-zinc-950">
                                  <StyleGroupControls
                                    group={g}
                                    style={selected.style}
                                    breakpoint={breakpoint}
                                    onPatch={applyStylePatch}
                                  />
                                </Accordion.Content>
                              </Accordion.Item>
                            ),
                          )}
                        </Accordion.Root>
                      </Tabs.Content>
                    ) : null}
                  </Tabs.Root>
                )}
                {selected?.kind === 'code-component' && (
                  <Tabs.Root defaultValue="props">
                    <Tabs.List className="mb-2 flex flex-wrap gap-1 border-b border-zinc-200 pb-1 dark:border-zinc-700">
                      <Tabs.Trigger
                        value="props"
                        className="rounded px-2 py-0.5 text-xs data-[state=active]:bg-indigo-100 data-[state=active]:dark:bg-indigo-950"
                      >
                        Props
                      </Tabs.Trigger>
                      {selected.slots && Object.keys(selected.slots).length > 0 ? (
                        <Tabs.Trigger
                          value="slots"
                          className="rounded px-2 py-0.5 text-xs data-[state=active]:bg-indigo-100 data-[state=active]:dark:bg-indigo-950"
                        >
                          Slots
                        </Tabs.Trigger>
                      ) : null}
                      {designer &&
                      (getComponent(selected.componentKey)?.styleRegions?.length ?? 0) > 0 ? (
                        <Tabs.Trigger
                          value="regions"
                          className="rounded px-2 py-0.5 text-xs data-[state=active]:bg-indigo-100 data-[state=active]:dark:bg-indigo-950"
                        >
                          Regions
                        </Tabs.Trigger>
                      ) : null}
                    </Tabs.List>
                    <Tabs.Content value="props">
                      <p className="mb-2 text-sm text-zinc-600 dark:text-zinc-400">
                        Component: {selected.componentKey}
                      </p>
                      {designer &&
                      (getComponent(selected.componentKey)?.variants?.length ?? 0) > 0 ? (
                        <label className="mb-3 flex flex-col gap-1 text-sm">
                          <span className="text-zinc-500">Variant</span>
                          <select
                            className="rounded border border-zinc-300 bg-white px-2 py-1 dark:border-zinc-600 dark:bg-zinc-900"
                            value={(selected.props.variant as string | undefined) ?? ''}
                            onChange={(e) => applyContentPatch({ variant: e.target.value })}
                          >
                            {(getComponent(selected.componentKey)?.variants ?? []).map((v) => (
                              <option key={v.key} value={v.key}>
                                {v.label}
                              </option>
                            ))}
                          </select>
                        </label>
                      ) : null}
                      <FieldEditors
                        fields={getComponent(selected.componentKey)?.propsSchema ?? []}
                        data={selected.props}
                        onChange={applyContentPatch}
                        fieldDisabled={contentFieldLocked}
                      />
                    </Tabs.Content>
                    {selected.slots && Object.keys(selected.slots).length > 0 ? (
                      <Tabs.Content value="slots" className="space-y-3 text-sm">
                        {Object.entries(selected.slots).map(([slotKey, nodes]) => (
                          <div key={slotKey}>
                            <p className="mb-1 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                              {slotKey}
                            </p>
                            <ul className="space-y-1">
                              {nodes.map((ch) => (
                                <li
                                  key={ch.id}
                                  className="flex items-center justify-between rounded border border-zinc-200 px-2 py-1 dark:border-zinc-700"
                                >
                                  <button
                                    type="button"
                                    className="text-left text-xs hover:underline"
                                    onClick={() => selectInTree(ch.id)}
                                  >
                                    {nodeLabel(ch)}
                                  </button>
                                  {designer ? (
                                    <button
                                      type="button"
                                      className="text-xs text-red-600 dark:text-red-400"
                                      onClick={() => {
                                        try {
                                          pushAst(removeNodeById(present, ch.id))
                                        } catch {
                                          /* noop */
                                        }
                                      }}
                                    >
                                      Remove
                                    </button>
                                  ) : null}
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </Tabs.Content>
                    ) : null}
                    {designer &&
                    (getComponent(selected.componentKey)?.styleRegions?.length ?? 0) > 0 ? (
                      <Tabs.Content value="regions">
                        <Accordion.Root type="multiple" className="space-y-1">
                          {(getComponent(selected.componentKey)?.styleRegions ?? []).map((reg) => (
                            <Accordion.Item
                              key={reg.key}
                              value={reg.key}
                              className="overflow-hidden rounded border border-zinc-200 dark:border-zinc-700"
                            >
                              <Accordion.Header>
                                <Accordion.Trigger className="flex w-full items-center justify-between bg-zinc-50 px-2 py-2 text-left text-xs font-medium text-zinc-700 dark:bg-zinc-900 dark:text-zinc-200">
                                  {reg.label}
                                  <span className="text-zinc-400">▾</span>
                                </Accordion.Trigger>
                              </Accordion.Header>
                              <Accordion.Content className="border-t border-zinc-200 bg-white px-2 py-2 dark:border-zinc-700 dark:bg-zinc-950">
                                {reg.contract.allowedGroups.map((g) => (
                                  <div key={g} className="mb-3">
                                    <p className="mb-1 text-xs capitalize text-zinc-500">{g}</p>
                                    <StyleGroupControls
                                      group={g}
                                      style={selected.styleRegions?.[reg.key]}
                                      breakpoint={breakpoint}
                                      onPatch={(patch) => applyStyleRegionPatch(reg.key, patch)}
                                    />
                                  </div>
                                ))}
                              </Accordion.Content>
                            </Accordion.Item>
                          ))}
                        </Accordion.Root>
                      </Tabs.Content>
                    ) : null}
                  </Tabs.Root>
                )}
                {selected?.kind === 'asset-reference' && (
                  <div>
                    <p className="mb-1 text-sm text-zinc-600 dark:text-zinc-400">
                      Asset: {selected.assetSlug}
                    </p>
                    <p className="text-sm text-zinc-500">
                      Overrides and publishing are managed in the CMS asset document.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </Panel>
        </Group>

        <DragOverlay dropAnimation={null}>
          {dragOverlayLabel ? (
            <div className="rounded-md border border-indigo-300 bg-white px-3 py-2 text-sm shadow-lg dark:border-indigo-700 dark:bg-zinc-900">
              {dragOverlayLabel}
            </div>
          ) : null}
        </DragOverlay>

        <BuilderCommandPalette
          open={commandOpen}
          onOpenChange={setCommandOpen}
          primitives={primitives}
          components={components}
          assets={assets}
          pagesFetchUrl={pagesFetchUrl}
          visualBuilderPath={visualBuilderPath}
          onInsertPrimitive={(key) => {
            try {
              const stub = createPrimitiveStub(key)
              pushAst(insertRelativeToSelection(present, selectedId, stub))
            } catch {
              /* noop */
            }
          }}
          onInsertComponent={(key) => {
            try {
              const stub = createCodeComponentStub(key)
              pushAst(insertRelativeToSelection(present, selectedId, stub))
            } catch {
              /* noop */
            }
          }}
          onInsertAsset={(slug) => {
            try {
              const stub = createAssetReferenceStub(slug)
              pushAst(insertRelativeToSelection(present, selectedId, stub))
            } catch {
              /* noop */
            }
          }}
          onDuplicate={runDuplicateSelected}
          onDelete={runDeleteSelected}
          onDeselect={() => selectInTree(present.rootNode.id)}
        />

        <Dialog.Root open={saveAssetOpen} onOpenChange={setSaveAssetOpen}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-[210] bg-black/40" />
            <Dialog.Content className="fixed top-1/2 left-1/2 z-[211] w-[min(400px,90vw)] -translate-x-1/2 -translate-y-1/2 rounded-lg border border-zinc-200 bg-white p-4 shadow-xl dark:border-zinc-700 dark:bg-zinc-900">
              <Dialog.Title className="mb-2 text-sm font-semibold">
                Save subtree as asset
              </Dialog.Title>
              <p className="mb-3 text-xs text-zinc-500">
                Uses the currently selected node as the asset root ({selectedId.slice(0, 8)}…).
              </p>
              <label className="mb-2 flex flex-col gap-1 text-sm">
                <span className="text-zinc-500">Name</span>
                <input
                  className="rounded border border-zinc-300 px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
                  value={saveAssetName}
                  onChange={(e) => setSaveAssetName(e.target.value)}
                />
              </label>
              <label className="mb-2 flex flex-col gap-1 text-sm">
                <span className="text-zinc-500">Slug</span>
                <input
                  className="rounded border border-zinc-300 px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
                  value={saveAssetSlug}
                  onChange={(e) => setSaveAssetSlug(e.target.value)}
                />
              </label>
              {saveAssetErr ? (
                <p className="mb-2 text-xs text-red-600 dark:text-red-400">{saveAssetErr}</p>
              ) : null}
              <div className="mt-3 flex justify-end gap-2">
                <button
                  type="button"
                  className="rounded border border-zinc-300 px-3 py-1 text-sm dark:border-zinc-600"
                  onClick={() => setSaveAssetOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="rounded bg-indigo-600 px-3 py-1 text-sm text-white disabled:opacity-40"
                  disabled={saveAssetBusy}
                  onClick={() => void submitSaveAsset()}
                >
                  {saveAssetBusy ? 'Saving…' : 'Save'}
                </button>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
    </DndContext>
  )
}
