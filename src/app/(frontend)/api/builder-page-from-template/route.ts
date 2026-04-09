import config from '@payload-config'
import { getComponentRegistry, getPrimitiveRegistry } from '@repo/component-registry'
import {
  type BuilderAST,
  BuilderASTSchema,
  CURRENT_SCHEMA_VERSION,
  createNodeId,
  type Node,
  validateAST,
} from '@repo/composition-domain'
import { headers } from 'next/headers'
import { createLocalReq, getPayload } from 'payload'
import { ensureBuilderRegistry } from '@/builder/init-builder-registry'
import { can } from '@/features/auth/roles'

ensureBuilderRegistry()

function remapAstIds(ast: BuilderAST): void {
  const walk = (n: Node): void => {
    n.id = createNodeId()
    if (n.kind === 'primitive') {
      n.children?.forEach(walk)
    }
    if (n.kind === 'code-component' && n.slots) {
      for (const arr of Object.values(n.slots)) {
        arr.forEach(walk)
      }
    }
  }
  walk(ast.rootNode)
}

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

  const { title, slug, templateId } = body as {
    title?: unknown
    slug?: unknown
    templateId?: unknown
  }

  if (typeof title !== 'string' || !title.trim()) {
    return Response.json({ error: 'title required' }, { status: 400 })
  }
  if (typeof slug !== 'string' || !slug.trim()) {
    return Response.json({ error: 'slug required' }, { status: 400 })
  }
  if (typeof templateId !== 'number' || !Number.isInteger(templateId)) {
    return Response.json({ error: 'templateId must be an integer' }, { status: 400 })
  }

  const tpl = await payload.findByID({
    collection: 'builder-templates',
    id: templateId,
    depth: 0,
    req: await createLocalReq({ user }, payload),
    overrideAccess: false,
  })

  const rawAst = tpl?.ast
  const parsed = BuilderASTSchema.safeParse(rawAst)
  if (!parsed.success) {
    return Response.json({ error: 'Template AST invalid' }, { status: 400 })
  }

  const ast = structuredClone(parsed.data)
  ast.schemaVersion = CURRENT_SCHEMA_VERSION
  remapAstIds(ast)

  const v = validateAST(
    ast,
    getComponentRegistry() as ReadonlyMap<string, unknown>,
    getPrimitiveRegistry() as ReadonlyMap<string, unknown>,
  )
  if (!v.ok) {
    return Response.json({ error: 'Remapped AST validation failed' }, { status: 400 })
  }

  const payloadReq = await createLocalReq({ user }, payload)
  const page = await payload.create({
    collection: 'pages',
    draft: true,
    data: {
      title: title.trim(),
      slug: slug.trim(),
      layout: [],
      builderComposition: ast,
    },
    req: payloadReq,
    overrideAccess: false,
  })

  return Response.json({ ok: true, pageId: page.id })
}
