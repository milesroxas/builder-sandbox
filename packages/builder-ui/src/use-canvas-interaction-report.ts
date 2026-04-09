import type { PreviewMessage } from '@repo/composition-domain'
import { useEffect } from 'react'

/**
 * In the preview iframe: forward clicks and hover targets with `[data-node-id]` to the parent window.
 */
export function useCanvasInteractionReport(): void {
  useEffect(() => {
    const postHoverNone = (): void => {
      const msg: PreviewMessage = { type: 'CANVAS_NODE_HOVER', nodeId: null, rect: null }
      window.parent.postMessage(msg, '*')
    }

    const onClick = (e: MouseEvent): void => {
      const target = e.target as Element | null
      const el = target?.closest?.('[data-node-id]')
      if (!el) {
        return
      }
      const nodeId = el.getAttribute('data-node-id')
      if (!nodeId) {
        return
      }
      const r = el.getBoundingClientRect()
      const msg: PreviewMessage = {
        type: 'CANVAS_NODE_CLICK',
        nodeId,
        rect: { top: r.top, left: r.left, width: r.width, height: r.height },
      }
      window.parent.postMessage(msg, '*')
    }

    let raf = 0
    const onMove = (e: MouseEvent): void => {
      if (raf) {
        return
      }
      raf = requestAnimationFrame(() => {
        raf = 0
        const target = e.target as Element | null
        const el = target?.closest?.('[data-node-id]')
        if (!el) {
          postHoverNone()
          return
        }
        const nodeId = el.getAttribute('data-node-id')
        if (!nodeId) {
          postHoverNone()
          return
        }
        const r = el.getBoundingClientRect()
        const msg: PreviewMessage = {
          type: 'CANVAS_NODE_HOVER',
          nodeId,
          rect: { top: r.top, left: r.left, width: r.width, height: r.height },
        }
        window.parent.postMessage(msg, '*')
      })
    }

    document.addEventListener('click', onClick, true)
    document.addEventListener('mousemove', onMove, { passive: true })
    return () => {
      document.removeEventListener('click', onClick, true)
      document.removeEventListener('mousemove', onMove)
      if (raf) {
        cancelAnimationFrame(raf)
      }
    }
  }, [])
}
