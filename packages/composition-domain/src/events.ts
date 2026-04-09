import type { ValidationError } from './errors'
import type { AssetId, CompositionId, PageId, UserId } from './value-objects'

export type DomainEvent =
  | ComponentRegisteredEvent
  | AssetSavedEvent
  | AssetPublishedEvent
  | PagePublishedEvent
  | TokensUpdatedEvent
  | CompositionValidationFailedEvent

export type ComponentRegisteredEvent = {
  type: 'ComponentRegistered'
  componentKey: string
  registeredBy: UserId
  timestamp: string
}

export type AssetSavedEvent = {
  type: 'AssetSaved'
  assetId: AssetId
  version: number
  savedBy: UserId
  timestamp: string
}

export type AssetPublishedEvent = {
  type: 'AssetPublished'
  assetId: AssetId
  publishedBy: UserId
  timestamp: string
}

export type PagePublishedEvent = {
  type: 'PagePublished'
  pageId: PageId
  publishedBy: UserId
  timestamp: string
}

export type TokensUpdatedEvent = {
  type: 'TokensUpdated'
  changedKeys: string[]
  updatedBy?: UserId
  timestamp: string
}

export type CompositionValidationFailedEvent = {
  type: 'CompositionValidationFailed'
  compositionId: CompositionId
  errors: ValidationError[]
  timestamp: string
}
