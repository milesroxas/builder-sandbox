import type { StyleRegionDefinition } from '@repo/design-system'

export type BuilderElementBase = {
  key: string
  label: string
  category: string
  styleRegions?: StyleRegionDefinition[]
  previewImage?: string
  description?: string
}
