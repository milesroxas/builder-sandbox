import { describe, expect, it } from 'vitest'
import { CURRENT_SCHEMA_VERSION } from './schema-version'
import { validateAST } from './validate-ast'

const emptyMap = new Map<string, unknown>()

describe('validateAST', () => {
  it('returns ok for valid primitive with registries', () => {
    const ast = {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      rootNode: {
        id: 'r',
        kind: 'primitive',
        primitive: 'box',
      },
    }
    const prim = new Map([['box', {}]])
    const r = validateAST(ast, emptyMap, prim)
    expect(r.ok).toBe(true)
  })

  it('fails schema version mismatch', () => {
    const ast = {
      schemaVersion: 999,
      rootNode: {
        id: 'r',
        kind: 'primitive',
        primitive: 'box',
      },
    }
    const prim = new Map([['box', {}]])
    const r = validateAST(ast, emptyMap, prim)
    expect(r.ok).toBe(false)
    if (!r.ok) {
      expect(r.error.some((e) => e.code === 'SCHEMA_VERSION_MISMATCH')).toBe(true)
    }
  })

  it('fails zod parse for malformed payload', () => {
    const r = validateAST({ bogus: true }, emptyMap, emptyMap)
    expect(r.ok).toBe(false)
    if (!r.ok) {
      expect(r.error.length).toBeGreaterThan(0)
    }
  })

  it('fails unregistered primitive', () => {
    const ast = {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      rootNode: {
        id: 'r',
        kind: 'primitive',
        primitive: 'unknown-primitive',
      },
    }
    const r = validateAST(ast, emptyMap, new Map([['box', {}]]))
    expect(r.ok).toBe(false)
    if (!r.ok) {
      expect(r.error.some((e) => e.code === 'UNREGISTERED_PRIMITIVE')).toBe(true)
    }
  })

  it('fails unregistered component in nested slot', () => {
    const ast = {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      rootNode: {
        id: 'r',
        kind: 'code-component',
        componentKey: 'registered',
        props: {},
        slots: {
          main: [
            {
              id: 'inner',
              kind: 'code-component',
              componentKey: 'missing',
              props: {},
            },
          ],
        },
      },
    }
    const comps = new Map([['registered', {}]])
    const prim = new Map()
    const r = validateAST(ast, comps, prim)
    expect(r.ok).toBe(false)
    if (!r.ok) {
      expect(r.error.some((e) => e.code === 'UNREGISTERED_COMPONENT')).toBe(true)
    }
  })
})
