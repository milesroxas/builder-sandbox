import { describe, expect, it } from 'vitest'
import { BuilderASTSchema, NodeSchema, SlugSchema } from './schemas'

describe('SlugSchema', () => {
  it('accepts valid slugs', () => {
    expect(SlugSchema.safeParse('hello').success).toBe(true)
    expect(SlugSchema.safeParse('hello-world').success).toBe(true)
    expect(SlugSchema.safeParse('a1-b2').success).toBe(true)
  })

  it('rejects invalid slugs', () => {
    expect(SlugSchema.safeParse('').success).toBe(false)
    expect(SlugSchema.safeParse('Hello').success).toBe(false)
    expect(SlugSchema.safeParse('foo_bar').success).toBe(false)
    expect(SlugSchema.safeParse('foo ').success).toBe(false)
    expect(SlugSchema.safeParse('-foo').success).toBe(false)
  })
})

describe('NodeSchema', () => {
  it('rejects asset-reference inside code-component slot', () => {
    const raw = {
      id: 'n1',
      kind: 'code-component',
      componentKey: 'x',
      props: {},
      slots: {
        main: [
          {
            id: 'n2',
            kind: 'asset-reference',
            assetSlug: 'hero',
          },
        ],
      },
    }
    const r = NodeSchema.safeParse(raw)
    expect(r.success).toBe(false)
  })

  it('allows primitive inside slot', () => {
    const raw = {
      id: 'n1',
      kind: 'code-component',
      componentKey: 'x',
      props: {},
      slots: {
        main: [
          {
            id: 'n2',
            kind: 'primitive',
            primitive: 'text',
            content: { text: 'hi' },
          },
        ],
      },
    }
    expect(NodeSchema.safeParse(raw).success).toBe(true)
  })
})

describe('BuilderASTSchema', () => {
  it('parses minimal primitive tree', () => {
    const ast = {
      schemaVersion: 1,
      rootNode: {
        id: 'root',
        kind: 'primitive',
        primitive: 'stack',
        children: [
          {
            id: 'c1',
            kind: 'primitive',
            primitive: 'text',
            content: { text: 'Hello' },
          },
        ],
      },
    }
    const r = BuilderASTSchema.safeParse(ast)
    expect(r.success).toBe(true)
  })

  it('rejects missing schemaVersion', () => {
    const ast = {
      rootNode: { id: 'r', kind: 'primitive', primitive: 'box' },
    }
    expect(BuilderASTSchema.safeParse(ast).success).toBe(false)
  })

  it('rejects zero schemaVersion', () => {
    const ast = {
      schemaVersion: 0,
      rootNode: { id: 'r', kind: 'primitive', primitive: 'box' },
    }
    expect(BuilderASTSchema.safeParse(ast).success).toBe(false)
  })
})
