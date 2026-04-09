import { colorScale, radiusScale, shadowScale, spacingScale } from './scales'
import type { StyleProps } from './style-props'

/**
 * Resolve semantic token keys and raw scale keys to CSS values for preview.
 * Unknown tokens pass through unchanged (allows Payload overrides).
 */
export function resolveToken(path: string): string {
  const [group, key, ...rest] = path.split('.')
  if (rest.length > 0) {
    return path
  }
  if (group === 'color' && key && key in colorScale) {
    return colorScale[key as keyof typeof colorScale]
  }
  if (group === 'space' && key && key in spacingScale) {
    return spacingScale[key as keyof typeof spacingScale]
  }
  if (group === 'radius' && key && key in radiusScale) {
    return radiusScale[key as keyof typeof radiusScale]
  }
  if (group === 'shadow' && key && key in shadowScale) {
    return shadowScale[key as keyof typeof shadowScale]
  }
  return path
}

/** True if the token path looks like `group.key` with a known scale key. */
export function isKnownTokenPath(path: string): boolean {
  const [g, k] = path.split('.')
  if (!k) {
    return false
  }
  if (g === 'color') {
    return k in colorScale
  }
  if (g === 'space') {
    return k in spacingScale
  }
  if (g === 'radius') {
    return k in radiusScale
  }
  if (g === 'shadow') {
    return k in shadowScale
  }
  return false
}

export function collectTokenPathsFromStyle(style: StyleProps | undefined): string[] {
  if (!style) {
    return []
  }
  const out: string[] = []
  const walk = (v: unknown): void => {
    if (v === null || v === undefined) {
      return
    }
    if (typeof v === 'string' && v.includes('.')) {
      out.push(v)
      return
    }
    if (typeof v === 'object' && !Array.isArray(v)) {
      for (const x of Object.values(v)) {
        walk(x)
      }
    }
  }
  walk(style)
  return out
}
