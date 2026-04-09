import type { Responsive } from './responsive'
import type {
  BorderToken,
  ColorToken,
  ContainerToken,
  RadiusToken,
  ShadowToken,
  SpacingToken,
  TypographyToken,
} from './scales'

export type StyleProps = {
  layout?: {
    display?: Responsive<'block' | 'flex' | 'grid' | 'inline-flex' | 'none'>
    direction?: Responsive<'row' | 'column' | 'row-reverse' | 'column-reverse'>
    justify?: Responsive<'start' | 'center' | 'end' | 'space-between' | 'space-around'>
    align?: Responsive<'start' | 'center' | 'end' | 'stretch' | 'baseline'>
    wrap?: Responsive<'nowrap' | 'wrap' | 'wrap-reverse'>
    gap?: Responsive<SpacingToken>
  }
  size?: {
    width?: Responsive<SpacingToken | 'auto' | 'full' | 'fit'>
    maxWidth?: Responsive<ContainerToken | SpacingToken>
    minWidth?: Responsive<SpacingToken>
    height?: Responsive<SpacingToken | 'auto' | 'full' | 'screen'>
    minHeight?: Responsive<SpacingToken | 'screen'>
    grow?: Responsive<0 | 1>
    shrink?: Responsive<0 | 1>
  }
  space?: {
    paddingTop?: Responsive<SpacingToken>
    paddingRight?: Responsive<SpacingToken>
    paddingBottom?: Responsive<SpacingToken>
    paddingLeft?: Responsive<SpacingToken>
    marginTop?: Responsive<SpacingToken | 'auto'>
    marginRight?: Responsive<SpacingToken | 'auto'>
    marginBottom?: Responsive<SpacingToken | 'auto'>
    marginLeft?: Responsive<SpacingToken | 'auto'>
  }
  surface?: {
    background?: Responsive<ColorToken>
    borderColor?: Responsive<ColorToken>
    borderWidth?: Responsive<BorderToken>
    borderStyle?: Responsive<'solid' | 'dashed' | 'none'>
    radius?: Responsive<RadiusToken>
    shadow?: Responsive<ShadowToken>
    opacity?: Responsive<number>
  }
  typography?: {
    textStyle?: Responsive<TypographyToken>
    textColor?: Responsive<ColorToken>
    align?: Responsive<'left' | 'center' | 'right' | 'justify'>
    lineClamp?: Responsive<number>
    decoration?: Responsive<'none' | 'underline' | 'line-through'>
  }
  grid?: {
    columns?: Responsive<string>
    rows?: Responsive<string>
    columnGap?: Responsive<SpacingToken>
    rowGap?: Responsive<SpacingToken>
    autoFlow?: Responsive<'row' | 'column' | 'dense'>
    placeItems?: Responsive<'start' | 'center' | 'end' | 'stretch'>
  }
  visibility?: {
    hidden?: Responsive<boolean>
    overflow?: Responsive<'visible' | 'hidden' | 'scroll' | 'auto'>
    overflowX?: Responsive<'visible' | 'hidden' | 'scroll' | 'auto'>
    overflowY?: Responsive<'visible' | 'hidden' | 'scroll' | 'auto'>
  }
}
