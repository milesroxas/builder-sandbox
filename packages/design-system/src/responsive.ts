export const BREAKPOINTS = ['base', 'mobile', 'tablet', 'desktop', 'wide'] as const

export type BreakpointKey = (typeof BREAKPOINTS)[number]

export type Responsive<T> = Partial<Record<BreakpointKey, T>>
