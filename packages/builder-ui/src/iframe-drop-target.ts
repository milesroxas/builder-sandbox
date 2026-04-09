import type { BuilderAST } from '@repo/composition-domain'
import type { MoveTarget } from './ast-mutations'
import { resolveAppendTarget } from './ast-mutations'

/** Map pointer (viewport) to a drop target using the preview iframe DOM. Same-origin only. */
export function resolveMoveTargetFromIframePointer(
  iframe: HTMLIFrameElement | null,
  clientX: number,
  clientY: number,
  ast: BuilderAST,
): MoveTarget | null {
  if (!iframe?.contentDocument?.documentElement) {
    return null
  }
  const rect = iframe.getBoundingClientRect()
  if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
    return null
  }
  const x = clientX - rect.left
  const y = clientY - rect.top
  const doc = iframe.contentDocument
  const el = doc.elementFromPoint(x, y)
  const hit = el?.closest?.('[data-node-id]') ?? null
  const nodeId = hit?.getAttribute('data-node-id')
  if (!nodeId) {
    return null
  }
  const t = resolveAppendTarget(ast, nodeId)
  return t ?? null
}
