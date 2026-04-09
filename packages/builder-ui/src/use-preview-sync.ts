import type { BuilderAST, PreviewMessage } from '@repo/composition-domain'
import { BuilderASTSchema } from '@repo/composition-domain'
import { useCallback, useEffect, useRef } from 'react'

export type PreviewSyncHandlers = {
  onASTUpdate: (ast: BuilderAST) => void
  onParentSelectNode?: (nodeId: string) => void
}

export function usePreviewSync(handlers: PreviewSyncHandlers): void {
  const handlersRef = useRef(handlers)
  handlersRef.current = handlers

  const handler = useCallback((event: MessageEvent<PreviewMessage>) => {
    if (!event.data || typeof event.data !== 'object' || !('type' in event.data)) {
      return
    }
    const { type } = event.data
    if (type === 'AST_UPDATE') {
      const result = BuilderASTSchema.safeParse(event.data.ast)
      if (!result.success) {
        console.warn('[preview-sync] Invalid AST received via postMessage', result.error)
        return
      }
      handlersRef.current.onASTUpdate(result.data)
      return
    }
    if (type === 'PARENT_SELECT_NODE') {
      handlersRef.current.onParentSelectNode?.(event.data.nodeId)
    }
  }, [])

  useEffect(() => {
    window.addEventListener('message', handler)
    return () => window.removeEventListener('message', handler)
  }, [handler])
}
