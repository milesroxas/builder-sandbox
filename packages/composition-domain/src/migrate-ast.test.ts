import { describe, expect, it } from 'vitest'
import { ensureCurrentSchemaVersion, migrateAST } from './migrate-ast'
import { CURRENT_SCHEMA_VERSION } from './schema-version'
import type { BuilderAST } from './schemas'

const sample: BuilderAST = {
  schemaVersion: 0,
  rootNode: {
    id: 'r',
    kind: 'primitive',
    primitive: 'box',
  },
}

describe('migrateAST', () => {
  it('rejects downgrade', () => {
    expect(() => migrateAST(sample, 2, 1)).toThrow(RangeError)
  })

  it('rejects target above runtime', () => {
    expect(() => migrateAST(sample, 1, 99)).toThrow(RangeError)
  })

  it('migrates 0 to 1', () => {
    const out = migrateAST(sample, 0, 1)
    expect(out.schemaVersion).toBe(1)
    expect(out.rootNode).toEqual(sample.rootNode)
  })

  it('no-op when from === to', () => {
    const v1: BuilderAST = { ...sample, schemaVersion: 1 }
    const out = migrateAST(v1, 1, 1)
    expect(out.schemaVersion).toBe(1)
  })
})

describe('ensureCurrentSchemaVersion', () => {
  it('migrates legacy v0 to current', () => {
    const out = ensureCurrentSchemaVersion({ ...sample, schemaVersion: 0 })
    expect(out.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
  })

  it('returns same shape when already current', () => {
    const v1: BuilderAST = { ...sample, schemaVersion: CURRENT_SCHEMA_VERSION }
    expect(ensureCurrentSchemaVersion(v1)).toEqual(v1)
  })

  it('throws when AST is newer than runtime', () => {
    const future: BuilderAST = { ...sample, schemaVersion: CURRENT_SCHEMA_VERSION + 99 }
    expect(() => ensureCurrentSchemaVersion(future)).toThrow(RangeError)
  })
})
