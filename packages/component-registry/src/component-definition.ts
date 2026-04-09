import type React from 'react'
import type { BuilderElementBase } from './base'
import type { BuilderField } from './fields'
import type { SlotDefinition } from './slots'
import type { VariantDefinition } from './variants'

export type BuilderComponentDefinition<
  TProps extends Record<string, unknown> = Record<string, unknown>,
> = BuilderElementBase & {
  kind: 'code-component'
  component: React.ComponentType<TProps>
  runtime: 'server' | 'client'
  propsSchema: BuilderField[]
  slots?: SlotDefinition[]
  variants?: VariantDefinition[]
  defaultProps?: Partial<TProps>
}
