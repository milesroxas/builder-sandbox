import config from '@payload-config'
import { getComponentRegistry, getPrimitiveRegistry } from '@repo/component-registry'
import { BuilderASTSchema, validateAST } from '@repo/composition-domain'
import { headers } from 'next/headers'
import { createLocalReq, getPayload } from 'payload'
import { ensureBuilderRegistry } from '@/builder/init-builder-registry'

ensureBuilderRegistry()

export async function PATCH(req: Request): Promise<Response> {
  const payload = await getPayload({ config })
  const requestHeaders = await headers()
  const { user } = await payload.auth({ headers: requestHeaders })
  if (!user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  if (!body || typeof body !== 'object' || !('pageId' in body) || !('ast' in body)) {
    return Response.json({ error: 'Expected pageId and ast' }, { status: 400 })
  }

  const pageId = (body as { pageId: unknown }).pageId
  const ast = (body as { ast: unknown }).ast
  if (typeof pageId !== 'number' || !Number.isInteger(pageId)) {
    return Response.json({ error: 'pageId must be an integer' }, { status: 400 })
  }

  const parsed = BuilderASTSchema.safeParse(ast)
  if (!parsed.success) {
    return Response.json({ error: 'Invalid AST shape' }, { status: 400 })
  }

  const v = validateAST(
    parsed.data,
    getComponentRegistry() as ReadonlyMap<string, unknown>,
    getPrimitiveRegistry() as ReadonlyMap<string, unknown>,
  )
  if (!v.ok) {
    return Response.json({ error: 'AST validation failed' }, { status: 400 })
  }

  const payloadReq = await createLocalReq({ user }, payload)
  await payload.update({
    collection: 'pages',
    id: pageId,
    data: { builderComposition: parsed.data },
    req: payloadReq,
    overrideAccess: false,
  })

  return Response.json({ ok: true })
}
