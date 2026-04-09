import { describe, expect, it } from 'vitest'
import { validatePublish } from './publish-validation'
import { CURRENT_SCHEMA_VERSION } from './schema-version'

const validAst = {
  schemaVersion: CURRENT_SCHEMA_VERSION,
  rootNode: {
    id: 'r',
    kind: 'primitive',
    primitive: 'box',
  },
}

const maps = {
  componentRegistry: new Map<string, unknown>(),
  primitiveRegistry: new Map([['box', {}]]),
}

describe('validatePublish', () => {
  it('blocks missing SEO title when required', () => {
    const r = validatePublish({
      ...maps,
      ast: validAst,
      requireSeoTitle: true,
      seo: {},
    })
    expect(r.ok).toBe(false)
    if (!r.ok) {
      expect(r.error.some((e) => e.path === 'seo.title')).toBe(true)
    }
  })

  it('passes when SEO satisfied and AST valid', () => {
    const r = validatePublish({
      ...maps,
      ast: validAst,
      requireSeoTitle: true,
      seo: { title: 'Ok' },
    })
    expect(r.ok).toBe(true)
  })

  it('reports broken media', () => {
    const r = validatePublish({
      ...maps,
      ast: validAst,
      mediaIdsInAst: new Set(['missing-id']),
      existingMediaIds: new Set(['other-id']),
    })
    expect(r.ok).toBe(false)
    if (!r.ok) {
      expect(r.error.some((e) => e.code === 'BROKEN_MEDIA_REFERENCE')).toBe(true)
    }
  })
})
