import { describe, expect, it } from 'vitest'
import { createNodeId, createSlug } from './value-objects'

describe('createSlug', () => {
  it('normalizes mixed case and spaces', () => {
    expect(createSlug('  Hello World  ')).toBe('hello-world')
  })

  it('throws on empty after normalization', () => {
    expect(() => createSlug('!!!')).toThrow()
  })
})

describe('createNodeId', () => {
  it('returns a non-empty string', () => {
    expect(createNodeId().length).toBeGreaterThan(0)
  })
})
