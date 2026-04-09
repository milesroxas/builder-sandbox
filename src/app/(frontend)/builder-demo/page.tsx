import { CURRENT_SCHEMA_VERSION } from '@repo/composition-domain'
import { resolveToken } from '@repo/design-system'
import { RenderNode } from '@repo/renderer'
import { getRendererRegistries } from '@/builder/init-builder-registry'

export default function BuilderDemoPage() {
  const { componentRegistry, primitiveRegistry } = getRendererRegistries()

  const ast = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    rootNode: {
      id: 'root',
      kind: 'primitive' as const,
      primitive: 'stack',
      children: [
        {
          id: 't1',
          kind: 'primitive' as const,
          primitive: 'heading',
          content: { level: 1, text: 'Builder demo' },
        },
        {
          id: 't2',
          kind: 'primitive' as const,
          primitive: 'text',
          content: { text: 'Hardcoded BuilderAST rendered with shared renderer.' },
        },
      ],
    },
  }

  return (
    <div className="container py-16">
      <RenderNode
        node={ast.rootNode}
        ctx={{
          componentRegistry,
          primitiveRegistry,
          resolveAsset: async () => null,
          resolveToken,
        }}
      />
    </div>
  )
}
