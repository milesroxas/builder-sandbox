import { CURRENT_SCHEMA_VERSION } from '@repo/composition-domain'
import { describe, expect, it } from 'vitest'
import { resolveMoveTargetFromIframePointer } from './iframe-drop-target'

describe('iframe-drop-target', () => {
  it('returns null without iframe document', () => {
    const ast = {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      rootNode: {
        id: 'root',
        kind: 'primitive' as const,
        primitive: 'stack',
        children: [],
      },
    }
    expect(resolveMoveTargetFromIframePointer(null, 0, 0, ast)).toBeNull()
  })
})
