import type { StyleProps } from '@repo/composition-domain'
import type { BreakpointKey } from '@repo/design-system'
import { BREAKPOINTS, resolveToken } from '@repo/design-system'
import type { CSSProperties } from 'react'

type Resolver = (tokenPath: string) => string

function walkResponsive<T extends string | number | boolean>(
  group: string,
  prop: string,
  val: Partial<Record<BreakpointKey, T>> | T | undefined,
  resolveTokenFn: Resolver,
  setVar: (group: string, prop: string, bp: BreakpointKey | 'base', value: string) => void,
): void {
  if (val === undefined) {
    return
  }
  if (typeof val === 'object' && val !== null && !Array.isArray(val)) {
    for (const bp of BREAKPOINTS) {
      const inner = (val as Partial<Record<BreakpointKey, T>>)[bp]
      if (inner !== undefined) {
        const s = typeof inner === 'string' ? resolveTokenFn(inner) : String(inner)
        setVar(group, prop, bp, s)
      }
    }
    return
  }
  const scalar = val as T
  const s = typeof scalar === 'string' ? resolveTokenFn(scalar) : String(scalar)
  setVar(group, prop, 'base', s)
}

/** CSS custom property names follow `--group-prop-bp` for responsive overrides. */
export function resolveStyleProps(
  style: StyleProps | undefined,
  resolveTokenFn: Resolver,
): { className: string; style: CSSProperties } {
  const classNames: string[] = []
  const cssVars: Record<string, string> = {}

  if (!style) {
    return { className: '', style: {} }
  }

  const setVar = (g: string, prop: string, bp: BreakpointKey | 'base', value: string): void => {
    const suffix = bp === 'base' ? 'base' : bp
    cssVars[`--${g}-${prop}-${suffix}`] = value
  }

  const walk = (group: string, key: string, v: unknown) =>
    walkResponsive(group, key, v as never, resolveTokenFn, setVar)

  Object.entries(style.layout ?? {}).forEach(([k, v]) => {
    walk('layout', k, v)
  })
  Object.entries(style.size ?? {}).forEach(([k, v]) => {
    walk('size', k, v)
  })
  Object.entries(style.space ?? {}).forEach(([k, v]) => {
    walk('space', k, v)
  })
  Object.entries(style.surface ?? {}).forEach(([k, v]) => {
    walk('surface', k, v)
  })
  Object.entries(style.typography ?? {}).forEach(([k, v]) => {
    walk('typography', k, v)
  })
  Object.entries(style.grid ?? {}).forEach(([k, v]) => {
    walk('grid', k, v)
  })
  Object.entries(style.visibility ?? {}).forEach(([k, v]) => {
    walk('visibility', k, v)
  })

  classNames.push('builder-node')

  return {
    className: classNames.join(' '),
    style: cssVars as CSSProperties,
  }
}

export const defaultResolveStyleProps = (style: StyleProps | undefined) =>
  resolveStyleProps(style, resolveToken)
