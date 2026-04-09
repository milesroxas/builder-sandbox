import type { StyleProps } from '@repo/composition-domain'
import type { StyleContract } from '@repo/design-system'
import type React from 'react'
import type { BuilderElementBase } from './base'
import type { BuilderField } from './fields'

export type PrimitiveRenderProps = {
  content: Record<string, unknown>
  style: StyleProps
  className?: string
  inlineStyle?: React.CSSProperties
  children?: React.ReactNode
  'data-node-id'?: string
}

export type PrimitiveDefinition = BuilderElementBase & {
  kind: 'primitive'
  primitiveKey: string
  allowedChildren: string[] | 'any' | 'none'
  styleContract: StyleContract
  contentSchema?: BuilderField[]
  defaultContent?: Record<string, unknown>
  render: React.ComponentType<PrimitiveRenderProps>
  accessibilityRole?: React.AriaRole
}
