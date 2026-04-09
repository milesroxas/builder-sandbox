import configPromise from '@payload-config'
import type { BuilderAST } from '@repo/composition-domain'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import { type ReactNode, Suspense } from 'react'
import { getMeUser } from '@/utilities/getMeUser'
import { BuilderPageClient } from './BuilderPageClient'

export default async function BuilderPage({
  searchParams,
}: {
  searchParams: Promise<{ pageId?: string; mode?: string }>
}): Promise<ReactNode> {
  const sp = await searchParams
  const mode = sp.mode === 'content' ? 'content' : 'designer'
  const { user } = await getMeUser({ nullUserRedirect: '/admin/login' })

  let pageId: number | undefined
  let pageTitle: string | undefined
  let initialAst: BuilderAST | undefined

  const raw = sp.pageId
  if (raw) {
    const id = Number.parseInt(raw, 10)
    if (!Number.isInteger(id)) {
      notFound()
    }
    const payload = await getPayload({ config: configPromise })
    try {
      const page = await payload.findByID({
        collection: 'pages',
        id,
        depth: 0,
        user,
        overrideAccess: false,
      })
      pageId = id
      pageTitle = page.title
      const comp = page.builderComposition
      if (comp && typeof comp === 'object' && comp !== null && 'rootNode' in comp) {
        initialAst = comp as BuilderAST
      }
    } catch {
      notFound()
    }
  }

  return (
    <div className="container max-w-[1600px] py-4">
      <Suspense fallback={<p className="text-sm text-zinc-500">Loading builder…</p>}>
        <BuilderPageClient
          mode={mode}
          pageId={pageId}
          pageTitle={pageTitle}
          initialAst={initialAst}
        />
      </Suspense>
    </div>
  )
}
