export const STYLE_GROUPS = [
  'layout',
  'size',
  'space',
  'surface',
  'typography',
  'grid',
  'visibility',
] as const

export type StyleGroup = (typeof STYLE_GROUPS)[number]
