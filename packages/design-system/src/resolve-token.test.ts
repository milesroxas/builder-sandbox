import { describe, expect, it } from 'vitest'
import { isKnownTokenPath, resolveToken } from './resolve-token'

describe('resolveToken', () => {
  it('resolves color scale path', () => {
    expect(resolveToken('color.neutral-900')).toBe('#171717')
  })

  it('passes through unknown paths', () => {
    expect(resolveToken('custom.foo')).toBe('custom.foo')
  })

  it('passes through dotted extra segments', () => {
    expect(resolveToken('color.neutral-900.extra')).toBe('color.neutral-900.extra')
  })
})

describe('isKnownTokenPath', () => {
  it('returns true for known color', () => {
    expect(isKnownTokenPath('color.brand-600')).toBe(true)
  })

  it('returns false for bogus', () => {
    expect(isKnownTokenPath('color.not-real')).toBe(false)
    expect(isKnownTokenPath('nope')).toBe(false)
  })
})
