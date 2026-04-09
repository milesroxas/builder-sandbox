import type { StyleGroup } from './style-groups'
import type { StyleProps } from './style-props'

export type StyleContract = {
  allowedGroups: StyleGroup[]
  defaults?: Partial<StyleProps>
  locked?: Partial<StyleProps>
}

export type StyleRegionDefinition = {
  key: string
  label: string
  contract: StyleContract
}
