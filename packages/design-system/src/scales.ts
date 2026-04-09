export const colorScale = {
  'neutral-0': '#ffffff',
  'neutral-50': '#fafafa',
  'neutral-100': '#f5f5f5',
  'neutral-200': '#e5e5e5',
  'neutral-300': '#d4d4d4',
  'neutral-500': '#737373',
  'neutral-700': '#404040',
  'neutral-900': '#171717',
  'brand-400': '#818cf8',
  'brand-600': '#4f46e5',
  'brand-900': '#1e1b4b',
  'success-500': '#22c55e',
  'warning-500': '#f59e0b',
  'error-500': '#ef4444',
} as const

export const spacingScale = {
  '0': '0px',
  '1': '4px',
  '2': '8px',
  '3': '12px',
  '4': '16px',
  '5': '20px',
  '6': '24px',
  '8': '32px',
  '10': '40px',
  '12': '48px',
  '16': '64px',
  '20': '80px',
  '24': '96px',
  '32': '128px',
} as const

export const radiusScale = {
  none: '0px',
  sm: '4px',
  md: '8px',
  lg: '12px',
  xl: '16px',
  '2xl': '24px',
  full: '9999px',
} as const

export const shadowScale = {
  none: 'none',
  sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
  md: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
  lg: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
  xl: '0 20px 25px -5px rgb(0 0 0 / 0.1)',
} as const

export type ColorToken = keyof typeof colorScale
export type SpacingToken = keyof typeof spacingScale
export type RadiusToken = keyof typeof radiusScale
export type ShadowToken = keyof typeof shadowScale
export type ContainerToken = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full'
export type BorderToken = '0' | '1' | '2' | '4'
export type TypographyToken =
  | 'display-xl'
  | 'display-lg'
  | 'display-md'
  | 'heading-lg'
  | 'heading-md'
  | 'heading-sm'
  | 'body-lg'
  | 'body-md'
  | 'body-sm'
  | 'label-lg'
  | 'label-md'
  | 'caption'
