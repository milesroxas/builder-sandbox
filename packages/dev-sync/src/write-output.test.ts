import { readFile, rm } from 'node:fs/promises'
import path from 'node:path'
import { CURRENT_SCHEMA_VERSION } from '@repo/composition-domain'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { writeOutput } from './write-output'

const tmp = path.join(process.cwd(), 'tmp-test-sync-out')

describe('writeOutput', () => {
  beforeEach(async () => {
    await rm(tmp, { recursive: true, force: true })
  })
  afterEach(async () => {
    await rm(tmp, { recursive: true, force: true })
  })

  it('writes manifest and stable JSON', async () => {
    const ast = {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      rootNode: { id: 'r', kind: 'primitive' as const, primitive: 'box' },
    }
    const r = await writeOutput({
      outputDir: tmp,
      assets: [{ slug: 'hero', name: 'Hero', ast }],
      templates: [{ slug: 'landing', name: 'Landing', ast }],
    })
    expect(r.ok).toBe(true)
    const manifest = JSON.parse(await readFile(path.join(tmp, 'manifest.json'), 'utf8'))
    expect(manifest.assets).toEqual(['hero'])
    expect(manifest.templates).toEqual(['landing'])
    const heroJson = await readFile(path.join(tmp, 'assets', 'hero.json'), 'utf8')
    expect(heroJson).toContain('"primitive": "box"')
  })

  it('writes empty catalogs', async () => {
    const r = await writeOutput({ outputDir: tmp, assets: [], templates: [] })
    expect(r.ok).toBe(true)
    const manifest = JSON.parse(await readFile(path.join(tmp, 'manifest.json'), 'utf8'))
    expect(manifest.assets).toEqual([])
    expect(manifest.templates).toEqual([])
  })
})
