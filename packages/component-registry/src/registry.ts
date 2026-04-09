import type { ComponentType } from 'react'
import type { BuilderComponentDefinition } from './component-definition'
import type { PrimitiveDefinition } from './primitive-definition'

const _components = new Map<string, BuilderComponentDefinition>()
const _primitives = new Map<string, PrimitiveDefinition>()

export const declareBuilderComponent = <TProps extends Record<string, unknown>>(
  component: ComponentType<TProps>,
  definition: Omit<BuilderComponentDefinition<TProps>, 'component' | 'kind'>,
): void => {
  if (_components.has(definition.key)) {
    throw new Error(`Builder component already registered: "${definition.key}"`)
  }
  _components.set(definition.key, {
    ...definition,
    component: component as BuilderComponentDefinition['component'],
    kind: 'code-component',
  })
}

export const registerPrimitive = (definition: PrimitiveDefinition): void => {
  if (_primitives.has(definition.primitiveKey)) {
    throw new Error(`Primitive already registered: "${definition.primitiveKey}"`)
  }
  _primitives.set(definition.primitiveKey, definition)
}

export const getComponent = (key: string): BuilderComponentDefinition | undefined =>
  _components.get(key)

export const getPrimitive = (key: string): PrimitiveDefinition | undefined => _primitives.get(key)

export const getComponentRegistry = (): ReadonlyMap<string, BuilderComponentDefinition> =>
  _components

export const getPrimitiveRegistry = (): ReadonlyMap<string, PrimitiveDefinition> => _primitives

/** @internal test isolation */
export const __resetRegistryForTests = (): void => {
  _components.clear()
  _primitives.clear()
}
