import { colorScale, spacingScale } from './scales'

export const semanticTokens = {
  color: {
    surfaceDefault: colorScale['neutral-0'],
    surfaceSubtle: colorScale['neutral-50'],
    surfaceMuted: colorScale['neutral-100'],
    surfaceBrand: colorScale['brand-600'],
    borderDefault: colorScale['neutral-200'],
    borderStrong: colorScale['neutral-300'],
    textPrimary: colorScale['neutral-900'],
    textSecondary: colorScale['neutral-500'],
    textInverse: colorScale['neutral-0'],
    textBrand: colorScale['brand-600'],
  },
  space: {
    componentPaddingSm: spacingScale['2'],
    componentPaddingMd: spacingScale['4'],
    componentPaddingLg: spacingScale['6'],
    sectionPaddingY: spacingScale['16'],
    sectionPaddingX: spacingScale['6'],
    cardGap: spacingScale['4'],
    stackGap: spacingScale['4'],
    inlineGap: spacingScale['2'],
  },
} as const

export type SemanticColorToken = keyof typeof semanticTokens.color
export type SemanticSpaceToken = keyof typeof semanticTokens.space
