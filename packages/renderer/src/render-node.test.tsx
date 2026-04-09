import {
  __resetRegistryForTests,
  getPrimitiveRegistry,
  registerAllPrimitives,
} from '@repo/component-registry'
import { CURRENT_SCHEMA_VERSION } from '@repo/composition-domain'
import { resolveToken } from '@repo/design-system'
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { RenderNode } from './render-node'

describe('RenderNode', () => {
  beforeEach(() => {
    __resetRegistryForTests()
    registerAllPrimitives()
  })

  it('renders a registered primitive tree', () => {
    const ast = {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      rootNode: {
        id: 'r',
        kind: 'primitive' as const,
        primitive: 'stack',
        children: [
          {
            id: 't',
            kind: 'primitive' as const,
            primitive: 'text',
            content: { text: 'Hello' },
          },
        ],
      },
    }

    render(
      <RenderNode
        node={ast.rootNode}
        ctx={{
          componentRegistry: new Map(),
          primitiveRegistry: getPrimitiveRegistry(),
          resolveAsset: async () => null,
          resolveToken,
        }}
      />,
    )

    expect(screen.getByText('Hello')).toBeTruthy()
  })
})
