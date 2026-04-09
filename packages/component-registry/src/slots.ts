export type SlotDefinition = {
  key: string
  label: string
  allowedChildKinds: Array<'primitive' | 'code-component'>
  allowedComponents?: string[]
  allowedPrimitives?: string[]
  minChildren?: number
  maxChildren?: number
}
