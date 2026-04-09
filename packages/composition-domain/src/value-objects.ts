export type PageId = string & { readonly __brand: 'PageId' }
export type AssetId = string & { readonly __brand: 'AssetId' }
export type TemplateId = string & { readonly __brand: 'TemplateId' }
export type CompositionId = string & { readonly __brand: 'CompositionId' }
export type NodeId = string & { readonly __brand: 'NodeId' }
export type UserId = string & { readonly __brand: 'UserId' }
export type Slug = string & { readonly __brand: 'Slug' }
export type ComponentKey = string & { readonly __brand: 'ComponentKey' }
export type PrimitiveKey = string & { readonly __brand: 'PrimitiveKey' }

export const createSlug = (raw: string): Slug => {
  const normalized = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  if (!normalized) {
    throw new Error(`Cannot create slug from: "${raw}"`)
  }
  return normalized as Slug
}

export const createNodeId = (): NodeId => crypto.randomUUID() as NodeId

export const asUserId = (raw: string | number): UserId => String(raw) as UserId
