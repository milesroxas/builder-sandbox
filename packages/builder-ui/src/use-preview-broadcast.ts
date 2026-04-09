import type { BuilderAST, PreviewMessage } from '@repo/composition-domain'
import { type RefObject, useEffect, useRef } from 'react'

/** Push the latest AST and selection into a same-origin preview iframe via postMessage. */
export function usePreviewBroadcast(
  ast: BuilderAST,
  selectedNodeId: string,
  iframeRef: RefObject<HTMLIFrameElement | null>,
): void {
  const astRef = useRef(ast)
  astRef.current = ast
  const selectedRef = useRef(selectedNodeId)
  selectedRef.current = selectedNodeId

  useEffect(() => {
    const win = iframeRef.current?.contentWindow
    if (!win) {
      return
    }
    const astMsg: PreviewMessage = { type: 'AST_UPDATE', ast }
    win.postMessage(astMsg, '*')
    const selMsg: PreviewMessage = {
      type: 'PARENT_SELECT_NODE',
      nodeId: selectedNodeId,
    }
    win.postMessage(selMsg, '*')
  }, [ast, selectedNodeId, iframeRef])

  useEffect(() => {
    const el = iframeRef.current
    if (!el) {
      return
    }
    const onLoad = (): void => {
      const win = el.contentWindow
      if (!win) {
        return
      }
      win.postMessage({ type: 'AST_UPDATE', ast: astRef.current }, '*')
      win.postMessage(
        { type: 'PARENT_SELECT_NODE', nodeId: selectedRef.current } satisfies PreviewMessage,
        '*',
      )
    }
    el.addEventListener('load', onLoad)
    return () => el.removeEventListener('load', onLoad)
  }, [iframeRef])
}
