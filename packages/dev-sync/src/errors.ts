import type { Result } from '@repo/composition-domain'

export type SyncError =
  | { kind: 'AuthFailed'; message: string }
  | { kind: 'NetworkError'; statusCode: number; message: string }
  | { kind: 'ValidationError'; path: string; issues: string[] }
  | { kind: 'WriteError'; filePath: string; message: string }
  | { kind: 'SchemaVersionMismatch'; expected: number; received: number; slug?: string }

export type SyncResult<T> = Result<T, SyncError>
