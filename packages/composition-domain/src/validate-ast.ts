import type { ValidationError } from './errors'
import type { Result } from './result'
import { err, ok } from './result'
import { CURRENT_SCHEMA_VERSION } from './schema-version'
import type { BuilderAST, Node } from './schemas'
import { BuilderASTSchema } from './schemas'

export const validateAST = (
  raw: unknown,
  componentRegistry: ReadonlyMap<string, unknown>,
  primitiveRegistry: ReadonlyMap<string, unknown>,
): Result<BuilderAST, ValidationError[]> => {
  const parsed = BuilderASTSchema.safeParse(raw)

  if (!parsed.success) {
    return err(
      parsed.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        code: 'INVALID_NODE_KIND' as const,
        message: issue.message,
      })),
    )
  }

  const ast = parsed.data
  const errors: ValidationError[] = []

  if (ast.schemaVersion !== CURRENT_SCHEMA_VERSION) {
    errors.push({
      path: 'schemaVersion',
      code: 'SCHEMA_VERSION_MISMATCH',
      message: `Expected schema version ${CURRENT_SCHEMA_VERSION}, received ${ast.schemaVersion}`,
    })
  }

  walkNode(ast.rootNode, componentRegistry, primitiveRegistry, 'rootNode', errors)

  return errors.length > 0 ? err(errors) : ok(ast)
}

const walkNode = (
  node: Node,
  componentRegistry: ReadonlyMap<string, unknown>,
  primitiveRegistry: ReadonlyMap<string, unknown>,
  path: string,
  errors: ValidationError[],
): void => {
  if (node.kind === 'code-component' && !componentRegistry.has(node.componentKey)) {
    errors.push({
      path: `${path}.componentKey`,
      code: 'UNREGISTERED_COMPONENT',
      message: `Component "${node.componentKey}" is not registered`,
      nodeId: node.id,
    })
  }

  if (node.kind === 'primitive' && !primitiveRegistry.has(node.primitive)) {
    errors.push({
      path: `${path}.primitive`,
      code: 'UNREGISTERED_PRIMITIVE',
      message: `Primitive "${node.primitive}" is not registered`,
      nodeId: node.id,
    })
  }

  if (node.kind === 'primitive') {
    node.children?.forEach((child, i) => {
      walkNode(child, componentRegistry, primitiveRegistry, `${path}.children[${i}]`, errors)
    })
  }

  if (node.kind === 'code-component' && node.slots) {
    Object.entries(node.slots).forEach(([slotKey, children]) => {
      children.forEach((child, i) => {
        walkNode(
          child,
          componentRegistry,
          primitiveRegistry,
          `${path}.slots.${slotKey}[${i}]`,
          errors,
        )
      })
    })
  }
}
