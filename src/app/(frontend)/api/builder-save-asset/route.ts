import config from '@payload-config'
import { getComponentRegistry, getPrimitiveRegistry } from '@repo/component-registry'
import { BuilderASTSchema, validateAST } from '@repo/composition-domain'
import { headers } from 'next/headers'
import { createLocalReq, getPayload } from 'payload'
import { ensureBuilderRegistry } from '@/builder/init-builder-registry'
import { can } from '@/features/auth/roles'

ensureBuilderRegistry()

export async function POST(req: Request): Promise<Response> {
  const payload = await getPayload({ config })
  const requestHeaders = await headers()
  const { user } = await payload.auth({ headers: requestHeaders })
  if (!user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (!can.editComposition(user.role as string | undefined)) {
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  if (!body || typeof body !== 'object') {
    return Response.json({ error: 'Invalid body' }, { status: 400 })
  }

  const { name, slug, category, ast } = body as {
    name?: unknown
    slug?: unknown
    category?: unknown
    ast?: unknown
  }

  if (typeof name !== 'string' || !name.trim()) {
    return Response.json({ error: 'name required' }, { status: 400 })
  }
  if (typeof slug !== 'string' || !slug.trim()) {
    return Response.json({ error: 'slug required' }, { status: 400 })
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
  const doc = await payload.create({
    collection: 'builder-assets',
    data: {
      name: name.trim(),
      slug: slug.trim(),
      category: typeof category === 'string' ? category : undefined,
      ast: parsed.data,
    },
    req: payloadReq,
    overrideAccess: false,
  })

  return Response.json({ ok: true, id: doc.id })
}
