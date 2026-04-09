import { beforeEach, describe, expect, it } from 'vitest'
import type { PrimitiveDefinition } from './primitive-definition'
import { registerAllPrimitives } from './register-all-primitives'
import {
  __resetRegistryForTests,
  declareBuilderComponent,
  getPrimitiveRegistry,
  registerPrimitive,
} from './registry'

const stubPrimitive = (key: string): PrimitiveDefinition => ({
  kind: 'primitive',
  key,
  primitiveKey: key,
  label: key,
  category: 'layout',
  allowedChildren: 'none',
  styleContract: { allowedGroups: ['layout'] },
  render: () => null,
})

describe('registry', () => {
  beforeEach(() => {
    __resetRegistryForTests()
  })

  it('throws on duplicate primitive', () => {
    registerPrimitive(stubPrimitive('dup'))
    expect(() => registerPrimitive(stubPrimitive('dup'))).toThrow(/already registered/)
  })

  it('throws on duplicate code component', () => {
    function NullComp() {
      return null
    }
    declareBuilderComponent(NullComp, {
      key: 'x',
      label: 'X',
      category: 'test',
      runtime: 'client',
      propsSchema: [],
    })
    function NullComp2() {
      return null
    }
    expect(() =>
      declareBuilderComponent(NullComp2, {
        key: 'x',
        label: 'X',
        category: 'test',
        runtime: 'client',
        propsSchema: [],
      }),
    ).toThrow(/already registered/)
  })

  it('registers 24 MVP primitives', () => {
    registerAllPrimitives()
    expect(getPrimitiveRegistry().size).toBe(24)
  })
})
