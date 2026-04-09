import { CURRENT_SCHEMA_VERSION } from '@repo/composition-domain'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchAssets } from './fetch-assets'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('fetchAssets', () => {
  it('returns SchemaVersionMismatch when ast version wrong', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              docs: [
                {
                  slug: 'a',
                  name: 'A',
                  ast: {
                    schemaVersion: 999,
                    rootNode: { id: 'r', kind: 'primitive', primitive: 'box' },
                  },
                },
              ],
            }),
          ),
      ),
    )

    const r = await fetchAssets({ apiUrl: 'http://localhost:3000', apiToken: 't' })
    expect(r.ok).toBe(false)
    if (!r.ok) {
      expect(r.error.kind).toBe('SchemaVersionMismatch')
    }
  })

  it('returns AuthFailed on 401', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('no', { status: 401 })),
    )
    const r = await fetchAssets({ apiUrl: 'http://localhost:3000', apiToken: 'bad' })
    expect(r.ok).toBe(false)
    if (!r.ok) {
      expect(r.error.kind).toBe('AuthFailed')
    }
  })

  it('validates and returns assets', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              docs: [
                {
                  slug: 'hero',
                  name: 'Hero',
                  ast: {
                    schemaVersion: CURRENT_SCHEMA_VERSION,
                    rootNode: { id: 'r', kind: 'primitive', primitive: 'box' },
                  },
                },
              ],
            }),
          ),
      ),
    )
    const r = await fetchAssets({ apiUrl: 'http://localhost:3000', apiToken: 'ok' })
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.value).toHaveLength(1)
      expect(r.value[0].slug).toBe('hero')
    }
  })
})
