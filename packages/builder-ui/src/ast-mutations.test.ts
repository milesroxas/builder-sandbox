import { registerAllPrimitives } from '@repo/component-registry'
import { CURRENT_SCHEMA_VERSION, type PrimitiveNode } from '@repo/composition-domain'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  createAssetReferenceStub,
  createPrimitiveStub,
  duplicateNodeById,
  extractSubtreeAst,
  insertChild,
  insertChildById,
  insertRelativeToSelection,
  mergeStyleProps,
  moveNodeTo,
  newTextPrimitive,
  nodeContainsId,
  removeNode,
  removeNodeById,
  reorderInContainer,
  updatePrimitiveContent,
} from './ast-mutations'

beforeAll(() => {
  registerAllPrimitives()
})

const baseAst = (): import('@repo/composition-domain').BuilderAST => ({
  schemaVersion: CURRENT_SCHEMA_VERSION,
  rootNode: {
    id: 'root',
    kind: 'primitive',
    primitive: 'stack',
    children: [],
  },
})

describe('ast-mutations', () => {
  it('insertChild adds at index', () => {
    const ast = baseAst()
    const child = newTextPrimitive('A')
    const next = insertChild(ast, [], 0, child)
    expect(next.rootNode.kind).toBe('primitive')
    if (next.rootNode.kind === 'primitive') {
      expect(next.rootNode.children?.length).toBe(1)
      expect(next.rootNode.children?.[0]).toEqual(child)
    }
  })

  it('removeNode throws on root path', () => {
    const ast = baseAst()
    expect(() => removeNode(ast, [])).toThrow(/cannot remove root/)
  })

  it('updatePrimitiveContent merges content', () => {
    let ast = baseAst()
    ast = insertChild(ast, [], 0, newTextPrimitive('old'))
    const next = updatePrimitiveContent(ast, [0], { text: 'new' })
    const n = next.rootNode
    expect(n.kind).toBe('primitive')
    if (n.kind === 'primitive') {
      expect((n.children?.[0] as { content?: { text?: string } })?.content?.text).toBe('new')
    }
  })

  it('insertChild throws if parent is not primitive', () => {
    const ast: import('@repo/composition-domain').BuilderAST = {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      rootNode: {
        id: 'r',
        kind: 'code-component',
        componentKey: 'x',
        props: {},
      },
    }
    expect(() => insertChild(ast, [], 0, newTextPrimitive('a'))).toThrow(/primitive/)
  })

  it('mergeStyleProps merges responsive gap breakpoints', () => {
    const a = mergeStyleProps(undefined, {
      layout: { gap: { base: '2' } },
    })
    const b = mergeStyleProps(a, {
      layout: { gap: { mobile: '4' } },
    })
    expect(b.layout?.gap).toEqual({ base: '2', mobile: '4' })
  })

  it('insertRelativeToSelection appends inside selected container', () => {
    const ast = baseAst()
    const box = createPrimitiveStub('box')
    const next = insertRelativeToSelection(ast, 'root', box)
    expect(next.rootNode.kind).toBe('primitive')
    if (next.rootNode.kind === 'primitive') {
      expect(next.rootNode.children?.length).toBe(1)
      expect(next.rootNode.children?.[0].kind).toBe('primitive')
      if (next.rootNode.children?.[0].kind === 'primitive') {
        expect(next.rootNode.children[0].primitive).toBe('box')
      }
    }
  })

  it('removeNodeById removes nested node', () => {
    let ast = baseAst()
    const text = newTextPrimitive('x')
    ast = insertChild(ast, [], 0, text)
    const id = ast.rootNode.kind === 'primitive' ? ast.rootNode.children?.[0]?.id : undefined
    expect(id).toBeDefined()
    if (!id) {
      throw new Error('expected child id')
    }
    const next = removeNodeById(ast, id)
    expect(next.rootNode.kind).toBe('primitive')
    if (next.rootNode.kind === 'primitive') {
      expect(next.rootNode.children?.length ?? 0).toBe(0)
    }
  })

  it('moveNodeTo reorders within same primitive parent', () => {
    let ast = baseAst()
    const a = newTextPrimitive('a')
    const b = newTextPrimitive('b')
    const c = newTextPrimitive('c')
    ast = insertChild(ast, [], 0, a)
    ast = insertChild(ast, [], 1, b)
    ast = insertChild(ast, [], 2, c)
    const root = ast.rootNode
    expect(root.kind).toBe('primitive')
    if (root.kind !== 'primitive' || !root.children) {
      throw new Error('expected primitive root')
    }
    const idB = root.children[1].id
    const next = moveNodeTo(ast, idB, { kind: 'primitive', parentId: 'root', index: 0 })
    const ch = next.rootNode.kind === 'primitive' ? next.rootNode.children : undefined
    expect(
      ch?.map((n) => (n.kind === 'primitive' ? (n.content as { text?: string })?.text : '')),
    ).toEqual(['b', 'a', 'c'])
  })

  it('moveNodeTo rejects nesting into descendant', () => {
    let ast = baseAst()
    ast = insertChild(ast, [], 0, createPrimitiveStub('stack'))
    const rootCh =
      ast.rootNode.kind === 'primitive' && ast.rootNode.children?.[0]?.kind === 'primitive'
        ? ast.rootNode.children[0]
        : null
    expect(rootCh).toBeTruthy()
    if (!rootCh) {
      throw new Error('expected stack child')
    }
    const inner = createPrimitiveStub('text')
    ast = insertChildById(ast, rootCh.id, 0, inner)

    expect(() =>
      moveNodeTo(ast, rootCh.id, { kind: 'primitive', parentId: inner.id, index: 0 }),
    ).toThrow(/descendant/)
  })

  it('reorderInContainer swaps slot children', () => {
    const ast: import('@repo/composition-domain').BuilderAST = {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      rootNode: {
        id: 'root',
        kind: 'code-component',
        componentKey: 'x',
        props: {},
        slots: {
          main: [newTextPrimitive('a'), newTextPrimitive('b')] as [PrimitiveNode, PrimitiveNode],
        },
      },
    }
    const next = reorderInContainer(
      ast,
      { kind: 'slot', componentId: 'root', slotKey: 'main' },
      0,
      1,
    )
    const slot = next.rootNode.kind === 'code-component' ? next.rootNode.slots?.main : undefined
    expect(
      slot?.map((n) => (n.kind === 'primitive' ? (n.content as { text?: string })?.text : '')),
    ).toEqual(['b', 'a'])
  })

  it('duplicateNodeById inserts a deep copy with new ids', () => {
    let ast = baseAst()
    ast = insertChild(ast, [], 0, createPrimitiveStub('stack'))
    const stackId =
      ast.rootNode.kind === 'primitive' && ast.rootNode.children?.[0]?.id
        ? ast.rootNode.children[0].id
        : ''
    ast = insertChildById(ast, stackId, 0, newTextPrimitive('hi'))
    const textId =
      ast.rootNode.kind === 'primitive' &&
      ast.rootNode.children?.[0]?.kind === 'primitive' &&
      ast.rootNode.children[0].children?.[0]?.id
        ? ast.rootNode.children[0].children[0].id
        : ''
    const next = duplicateNodeById(ast, textId)
    const stack = next.rootNode.kind === 'primitive' ? next.rootNode.children?.[0] : undefined
    expect(stack?.kind).toBe('primitive')
    if (stack?.kind === 'primitive' && stack.children) {
      expect(stack.children.length).toBe(2)
      expect(stack.children[0].id).not.toBe(stack.children[1].id)
      expect(stack.children[0].kind).toBe('primitive')
      expect(stack.children[1].kind).toBe('primitive')
    }
  })

  it('extractSubtreeAst clones single node tree', () => {
    let ast = baseAst()
    ast = insertChild(ast, [], 0, newTextPrimitive('only'))
    const id = ast.rootNode.kind === 'primitive' ? ast.rootNode.children?.[0]?.id : ''
    expect(id).toBeDefined()
    if (!id) {
      throw new Error('expected id')
    }
    const sub = extractSubtreeAst(ast, id)
    expect(sub.rootNode.kind).toBe('primitive')
    expect(sub.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
  })

  it('nodeContainsId finds nested targets', () => {
    let ast = baseAst()
    ast = insertChild(ast, [], 0, newTextPrimitive('x'))
    const root = ast.rootNode
    const childId = root.kind === 'primitive' ? root.children?.[0]?.id : ''
    expect(childId).toBeDefined()
    if (!childId) {
      throw new Error('expected childId')
    }
    expect(nodeContainsId(root, childId)).toBe(true)
  })

  it('createAssetReferenceStub normalizes slug', () => {
    const n = createAssetReferenceStub('  Hero Banner  ')
    expect(n.kind).toBe('asset-reference')
    if (n.kind === 'asset-reference') {
      expect(n.assetSlug).toBe('hero-banner')
    }
  })
})
