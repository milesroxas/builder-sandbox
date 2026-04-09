import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { err, ok } from '@repo/composition-domain'
import type { SyncResult } from './errors'
import type { AssetRow } from './fetch-assets'
import type { TemplateRow } from './fetch-templates'

export type WriteInput = {
  assets: AssetRow[]
  templates: TemplateRow[]
  outputDir: string
}

export async function writeOutput(input: WriteInput): Promise<SyncResult<{ outputDir: string }>> {
  const assetsDir = path.join(input.outputDir, 'assets')
  const templatesDir = path.join(input.outputDir, 'templates')

  try {
    await mkdir(assetsDir, { recursive: true })
    await mkdir(templatesDir, { recursive: true })
  } catch (e) {
    return err({
      kind: 'WriteError',
      filePath: input.outputDir,
      message: e instanceof Error ? e.message : String(e),
    })
  }

  const manifest: {
    generatedAt: string
    assets: string[]
    templates: string[]
  } = {
    generatedAt: new Date().toISOString(),
    assets: [],
    templates: [],
  }

  for (const a of input.assets) {
    const fp = path.join(assetsDir, `${a.slug}.json`)
    try {
      await writeFile(fp, `${JSON.stringify(a.ast, null, 2)}\n`, 'utf8')
      manifest.assets.push(a.slug)
    } catch (e) {
      return err({
        kind: 'WriteError',
        filePath: fp,
        message: e instanceof Error ? e.message : String(e),
      })
    }
  }

  for (const t of input.templates) {
    const fp = path.join(templatesDir, `${t.slug}.json`)
    try {
      await writeFile(fp, `${JSON.stringify(t.ast, null, 2)}\n`, 'utf8')
      manifest.templates.push(t.slug)
    } catch (e) {
      return err({
        kind: 'WriteError',
        filePath: fp,
        message: e instanceof Error ? e.message : String(e),
      })
    }
  }

  const mf = path.join(input.outputDir, 'manifest.json')
  try {
    await writeFile(mf, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')
  } catch (e) {
    return err({
      kind: 'WriteError',
      filePath: mf,
      message: e instanceof Error ? e.message : String(e),
    })
  }

  return ok({ outputDir: input.outputDir })
}
