export type ValidationErrorCode =
  | 'INVALID_NODE_KIND'
  | 'MISSING_REQUIRED_PROP'
  | 'ILLEGAL_NESTING'
  | 'ILLEGAL_SLOT_ASSIGNMENT'
  | 'UNSUPPORTED_STYLE_PROP'
  | 'INVALID_TOKEN_REFERENCE'
  | 'UNREGISTERED_COMPONENT'
  | 'UNREGISTERED_PRIMITIVE'
  | 'SCHEMA_VERSION_MISMATCH'
  | 'MISSING_ASSET_REFERENCE'
  | 'BROKEN_MEDIA_REFERENCE'

export type ValidationError = {
  path: string
  code: ValidationErrorCode
  message: string
  nodeId?: string
}
