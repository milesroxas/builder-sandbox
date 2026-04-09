import config from '@payload-config'
import type { BuilderAST } from '@repo/composition-domain'
import type { AdminViewServerProps } from 'payload'
import { getPayload } from 'payload'
import type { ReactElement } from 'react'
import { BuilderAdminClient } from './BuilderAdminClient'

export async function VisualBuilderView(props: AdminViewServerProps): Promise<ReactElement> {
  const raw = props.searchParams?.pageId
  const pageIdStr = Array.isArray(raw) ? raw[0] : raw
  const pageIdNum = pageIdStr !== undefined ? Number.parseInt(String(pageIdStr), 10) : Number.NaN
  const pageId = Number.isFinite(pageIdNum) ? pageIdNum : undefined

  let initialAst: BuilderAST | undefined
  let pageTitle: string | undefined

  if (pageId !== undefined) {
    const payload = await getPayload({ config })
    try {
      const page = await payload.findByID({
        collection: 'pages',
        id: pageId,
        depth: 0,
        req: props.initPageResult.req,
        overrideAccess: false,
      })
      if (page?.builderComposition && typeof page.builderComposition === 'object') {
        initialAst = page.builderComposition as BuilderAST
      }
      pageTitle = typeof page?.title === 'string' ? page.title : undefined
    } catch {
      initialAst = undefined
    }
  }

  return (
    <div className="gutter--left gutter--right flex min-h-screen flex-col">
      <BuilderAdminClient initialAst={initialAst} pageId={pageId} pageTitle={pageTitle} />
    </div>
  )
}
