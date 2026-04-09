import { ok } from '@repo/composition-domain'
import type { SyncResult } from './errors'
import { fetchAssets } from './fetch-assets'
import { fetchTemplates } from './fetch-templates'
import { generateTypes } from './generate-types'
import { writeOutput } from './write-output'

export type SyncOptions = {
  apiUrl: string
  apiToken: string
  outputDir: string
  slugFilter?: string[]
}

export type SyncSummary = {
  assetCount: number
  templateCount: number
  outputDir: string
}

export async function runSync(opts: SyncOptions): Promise<SyncResult<SyncSummary>> {
  const assets = await fetchAssets({
    apiUrl: opts.apiUrl,
    apiToken: opts.apiToken,
    slugFilter: opts.slugFilter,
  })
  if (!assets.ok) {
    return assets
  }

  const templates = await fetchTemplates({
    apiUrl: opts.apiUrl,
    apiToken: opts.apiToken,
  })
  if (!templates.ok) {
    return templates
  }

  const written = await writeOutput({
    assets: assets.value,
    templates: templates.value,
    outputDir: opts.outputDir,
  })
  if (!written.ok) {
    return written
  }

  const types = await generateTypes({
    assets: assets.value,
    outputDir: opts.outputDir,
  })
  if (!types.ok) {
    return types
  }

  return ok({
    assetCount: assets.value.length,
    templateCount: templates.value.length,
    outputDir: opts.outputDir,
  })
}
