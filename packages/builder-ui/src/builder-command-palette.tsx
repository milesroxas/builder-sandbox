'use client'

import * as Dialog from '@radix-ui/react-dialog'
import type { BuilderComponentDefinition, PrimitiveDefinition } from '@repo/component-registry'
import { Command } from 'cmdk'
import type { ReactNode } from 'react'
import { useCallback, useEffect, useState } from 'react'

export type BuilderPageSummary = { id: number | string; title: string }

export type BuilderCommandPaletteProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  primitives: PrimitiveDefinition[]
  components: BuilderComponentDefinition[]
  assets: { slug: string; name: string }[]
  /** If set, palette loads pages from this URL (e.g. /api/pages?depth=0&limit=40). */
  pagesFetchUrl?: string
  visualBuilderPath?: (pageId: string | number) => string
  onInsertPrimitive: (key: string) => void
  onInsertComponent: (key: string) => void
  onInsertAsset: (slug: string) => void
  onDuplicate: () => void
  onDelete: () => void
  onDeselect: () => void
}

export function BuilderCommandPalette(props: BuilderCommandPaletteProps): ReactNode {
  const {
    open,
    onOpenChange,
    primitives,
    components,
    assets,
    pagesFetchUrl,
    visualBuilderPath,
    onInsertPrimitive,
    onInsertComponent,
    onInsertAsset,
    onDuplicate,
    onDelete,
    onDeselect,
  } = props

  const [pages, setPages] = useState<BuilderPageSummary[]>([])

  const loadPages = useCallback(async () => {
    if (!pagesFetchUrl || !open) {
      return
    }
    try {
      const res = await fetch(pagesFetchUrl, { credentials: 'include' })
      if (!res.ok) {
        return
      }
      const json: unknown = await res.json()
      if (
        json &&
        typeof json === 'object' &&
        'docs' in json &&
        Array.isArray((json as { docs: unknown }).docs)
      ) {
        const docs = (json as { docs: Record<string, unknown>[] }).docs
        setPages(
          docs.map((d) => ({
            id: d.id as number | string,
            title: String(d.title ?? ''),
          })),
        )
      }
    } catch {
      setPages([])
    }
  }, [open, pagesFetchUrl])

  useEffect(() => {
    void loadPages()
  }, [loadPages])

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[200] bg-black/40 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content className="fixed top-[18%] left-1/2 z-[201] w-[min(560px,calc(100vw-2rem))] -translate-x-1/2 rounded-lg border border-zinc-200 bg-white p-0 shadow-xl dark:border-zinc-700 dark:bg-zinc-900">
          <Dialog.Title className="sr-only">Builder quick actions</Dialog.Title>
          <Dialog.Description className="sr-only">
            Search primitives, components, assets, pages, and actions.
          </Dialog.Description>
          <Command className="rounded-lg [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-zinc-500 [&_[cmdk-input-wrapper]_svg]:hidden">
            <Command.Input
              placeholder="Search…"
              className="w-full border-b border-zinc-200 bg-transparent px-3 py-3 text-sm outline-none dark:border-zinc-700"
            />
            <Command.List className="max-h-[320px] overflow-auto p-2">
              <Command.Empty className="py-6 text-center text-sm text-zinc-500">
                No results.
              </Command.Empty>

              <Command.Group heading="Actions">
                <Command.Item
                  value="action duplicate"
                  className="cursor-pointer rounded px-2 py-1.5 text-sm aria-selected:bg-indigo-100 dark:aria-selected:bg-indigo-950"
                  onSelect={() => {
                    onDuplicate()
                    onOpenChange(false)
                  }}
                >
                  Duplicate selected
                </Command.Item>
                <Command.Item
                  value="action delete"
                  className="cursor-pointer rounded px-2 py-1.5 text-sm aria-selected:bg-indigo-100 dark:aria-selected:bg-indigo-950"
                  onSelect={() => {
                    onDelete()
                    onOpenChange(false)
                  }}
                >
                  Delete selected
                </Command.Item>
                <Command.Item
                  value="action deselect escape"
                  className="cursor-pointer rounded px-2 py-1.5 text-sm aria-selected:bg-indigo-100 dark:aria-selected:bg-indigo-950"
                  onSelect={() => {
                    onDeselect()
                    onOpenChange(false)
                  }}
                >
                  Clear selection
                </Command.Item>
              </Command.Group>

              <Command.Group heading="Primitives">
                {primitives.map((p) => (
                  <Command.Item
                    key={p.primitiveKey}
                    value={`primitive ${p.label} ${p.primitiveKey}`}
                    className="cursor-pointer rounded px-2 py-1.5 text-sm aria-selected:bg-indigo-100 dark:aria-selected:bg-indigo-950"
                    onSelect={() => {
                      onInsertPrimitive(p.primitiveKey)
                      onOpenChange(false)
                    }}
                  >
                    {p.label}
                  </Command.Item>
                ))}
              </Command.Group>

              <Command.Group heading="Components">
                {components.map((c) => (
                  <Command.Item
                    key={c.key}
                    value={`component ${c.label} ${c.key}`}
                    className="cursor-pointer rounded px-2 py-1.5 text-sm aria-selected:bg-indigo-100 dark:aria-selected:bg-indigo-950"
                    onSelect={() => {
                      onInsertComponent(c.key)
                      onOpenChange(false)
                    }}
                  >
                    {c.label}
                  </Command.Item>
                ))}
              </Command.Group>

              <Command.Group heading="Assets">
                {assets.map((a) => (
                  <Command.Item
                    key={a.slug}
                    value={`asset ${a.name} ${a.slug}`}
                    className="cursor-pointer rounded px-2 py-1.5 text-sm aria-selected:bg-indigo-100 dark:aria-selected:bg-indigo-950"
                    onSelect={() => {
                      onInsertAsset(a.slug)
                      onOpenChange(false)
                    }}
                  >
                    {a.name} ({a.slug})
                  </Command.Item>
                ))}
              </Command.Group>

              {pagesFetchUrl ? (
                <Command.Group heading="Pages">
                  {pages.map((pg) => (
                    <Command.Item
                      key={String(pg.id)}
                      value={`page ${pg.title} ${pg.id}`}
                      className="cursor-pointer rounded px-2 py-1.5 text-sm aria-selected:bg-indigo-100 dark:aria-selected:bg-indigo-950"
                      onSelect={() => {
                        if (visualBuilderPath) {
                          window.location.href = visualBuilderPath(pg.id)
                        }
                        onOpenChange(false)
                      }}
                    >
                      {pg.title} (#{pg.id})
                    </Command.Item>
                  ))}
                </Command.Group>
              ) : null}
            </Command.List>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
