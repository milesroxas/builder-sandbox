import type { CanvasElementRect, PreviewMessage } from '@repo/composition-domain'
import { type RefObject, useEffect, useRef } from 'react'

export type CanvasSelectionInParent = {
  nodeId: string
  /** Bounding rect in the **parent** window viewport (iframe offset applied). */
  rect: CanvasElementRect
}

function offsetRect(rect: CanvasElementRect, iframeRect: DOMRectReadOnly): CanvasElementRect {
  return {
    top: iframeRect.top + rect.top,
    left: iframeRect.left + rect.left,
    width: rect.width,
    height: rect.height,
  }
}

/**
 * Listen for CANVAS_NODE_CLICK / HOVER from the preview iframe and map rects into parent coordinates.
 */
export function useCanvasMessages(
  iframeRef: RefObject<HTMLIFrameElement | null>,
  handlers: {
    onCanvasClick?: (payload: CanvasSelectionInParent) => void
    onCanvasHover?: (payload: CanvasSelectionInParent | null) => void
  },
): void {
  const handlersRef = useRef(handlers)
  handlersRef.current = handlers

  useEffect(() => {
    const onMsg = (event: MessageEvent<PreviewMessage>): void => {
      if (!event.data || typeof event.data !== 'object' || !('type' in event.data)) {
        return
      }
      if (event.source !== iframeRef.current?.contentWindow) {
        return
      }
      const iframeEl = iframeRef.current
      if (!iframeEl) {
        return
      }
      const iframeRect = iframeEl.getBoundingClientRect()

      if (event.data.type === 'CANVAS_NODE_CLICK') {
        const { nodeId, rect } = event.data
        if (!nodeId) {
          return
        }
        handlersRef.current.onCanvasClick?.({ nodeId, rect: offsetRect(rect, iframeRect) })
        return
      }
      if (event.data.type === 'CANVAS_NODE_HOVER') {
        const { nodeId, rect } = event.data
        if (!nodeId || !rect) {
          handlersRef.current.onCanvasHover?.(null)
          return
        }
        handlersRef.current.onCanvasHover?.({ nodeId, rect: offsetRect(rect, iframeRect) })
      }
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [iframeRef])
}
