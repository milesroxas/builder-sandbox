import type { BuilderAST } from '@repo/composition-domain'
import { BuilderASTSchema, CURRENT_SCHEMA_VERSION, err, ok } from '@repo/composition-domain'
import { z } from 'zod'
import type { SyncResult } from './errors'

const rowSchema = z.object({
  slug: z.string(),
  name: z.string(),
  ast: z.unknown(),
})

const listSchema = z.object({
  docs: z.array(rowSchema),
})

export type TemplateRow = { slug: string; name: string; ast: BuilderAST }

export async function fetchTemplates(opts: {
  apiUrl: string
  apiToken: string
}): Promise<SyncResult<TemplateRow[]>> {
  const base = opts.apiUrl.replace(/\/$/, '')
  const url = `${base}/api/builder-templates?limit=1000&depth=0`
  let res: Response
  try {
    res = await fetch(url, {
      headers: { Authorization: `Bearer ${opts.apiToken}` },
    })
  } catch (e) {
    return err({
      kind: 'NetworkError',
      statusCode: 0,
      message: e instanceof Error ? e.message : String(e),
    })
  }

  if (res.status === 401 || res.status === 403) {
    return err({ kind: 'AuthFailed', message: await res.text() })
  }

  if (!res.ok) {
    return err({ kind: 'NetworkError', statusCode: res.status, message: await res.text() })
  }

  const json: unknown = await res.json()
  const parsed = listSchema.safeParse(json)
  if (!parsed.success) {
    return err({
      kind: 'ValidationError',
      path: 'response',
      issues: parsed.error.issues.map((i) => i.message),
    })
  }

  const rows: TemplateRow[] = []
  for (const doc of parsed.data.docs) {
    const astParsed = BuilderASTSchema.safeParse(doc.ast)
    if (!astParsed.success) {
      return err({
        kind: 'ValidationError',
        path: `template:${doc.slug}:ast`,
        issues: astParsed.error.issues.map((i) => i.message),
      })
    }
    if (astParsed.data.schemaVersion !== CURRENT_SCHEMA_VERSION) {
      return err({
        kind: 'SchemaVersionMismatch',
        expected: CURRENT_SCHEMA_VERSION,
        received: astParsed.data.schemaVersion,
        slug: doc.slug,
      })
    }
    rows.push({ slug: doc.slug, name: doc.name, ast: astParsed.data })
  }

  return ok(rows)
}
