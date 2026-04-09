import type { BuilderAST } from './schemas'

export const BREAKPOINT_KEYS = ['base', 'mobile', 'tablet', 'desktop', 'wide'] as const
export type PreviewBreakpointKey = (typeof BREAKPOINT_KEYS)[number]

/** Element bounds from the preview iframe (iframe viewport coordinates). */
export type CanvasElementRect = {
  top: number
  left: number
  width: number
  height: number
}

export type PreviewMessage =
  | { type: 'AST_UPDATE'; ast: BuilderAST }
  | { type: 'NODE_SELECT'; nodeId: string }
  | { type: 'BREAKPOINT_CHANGE'; breakpoint: PreviewBreakpointKey }
  | { type: 'READY' }
  | { type: 'CANVAS_NODE_CLICK'; nodeId: string; rect: CanvasElementRect }
  | { type: 'CANVAS_NODE_HOVER'; nodeId: string | null; rect: CanvasElementRect | null }
  | { type: 'PARENT_SELECT_NODE'; nodeId: string }
