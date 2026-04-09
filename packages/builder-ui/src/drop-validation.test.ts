import { registerAllPrimitives } from '@repo/component-registry'
import { CURRENT_SCHEMA_VERSION } from '@repo/composition-domain'
import { beforeAll, describe, expect, it } from 'vitest'
import { createPrimitiveStub, newTextPrimitive } from './ast-mutations'
import { canMoveNodeTo, canPlaceChildInPrimitive, validatePlacement } from './drop-validation'

beforeAll(() => {
  registerAllPrimitives()
})

describe('drop-validation', () => {
  it('rejects children for spacer (none)', () => {
    expect(canPlaceChildInPrimitive('spacer', newTextPrimitive('x'))).toBe(false)
  })

  it('allows any child kinds under stack', () => {
    expect(canPlaceChildInPrimitive('stack', newTextPrimitive('x'))).toBe(true)
  })

  it('restricts columns to box and stack primitives only', () => {
    expect(canPlaceChildInPrimitive('columns', createPrimitiveStub('box'))).toBe(true)
    expect(canPlaceChildInPrimitive('columns', newTextPrimitive('x'))).toBe(false)
  })

  it('canMoveNodeTo rejects descendant targets', () => {
    const ast = {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      rootNode: {
        id: 'root',
        kind: 'primitive' as const,
        primitive: 'stack',
        children: [
          {
            id: 'a',
            kind: 'primitive' as const,
            primitive: 'stack',
            children: [
              {
                id: 'b',
                kind: 'primitive' as const,
                primitive: 'text',
                content: { text: 'x' },
              },
            ],
          },
        ],
      },
    }
    expect(canMoveNodeTo(ast, 'a', { kind: 'primitive', parentId: 'b', index: 0 })).toBe(false)
  })

  it('validatePlacement uses target parent primitive contract', () => {
    const ast = {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      rootNode: {
        id: 'root',
        kind: 'primitive' as const,
        primitive: 'columns',
        children: [],
      },
    }
    expect(
      validatePlacement(ast, newTextPrimitive('nope'), {
        kind: 'primitive',
        parentId: 'root',
        index: 0,
      }),
    ).toBe(false)
    expect(
      validatePlacement(ast, createPrimitiveStub('box'), {
        kind: 'primitive',
        parentId: 'root',
        index: 0,
      }),
    ).toBe(true)
  })
})
