import { getComponent, getPrimitive } from '@repo/component-registry'
import type {
  BuilderAST,
  CodeComponentNode,
  Node,
  PrimitiveNode,
  StyleProps,
} from '@repo/composition-domain'
import { createNodeId, createSlug } from '@repo/composition-domain'

export type NodePath = number[]

function cloneAst(ast: BuilderAST): BuilderAST {
  return structuredClone(ast)
}

function arrayMove<T>(arr: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= arr.length || to >= arr.length) {
    return [...arr]
  }
  const next = [...arr]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

export function nodeContainsId(node: Node, id: string): boolean {
  if (node.id === id) {
    return true
  }
  if (node.kind === 'primitive' && node.children) {
    return node.children.some((c) => nodeContainsId(c, id))
  }
  if (node.kind === 'code-component' && node.slots) {
    return Object.values(node.slots).some((arr) => arr.some((c) => nodeContainsId(c, id)))
  }
  return false
}

export type MoveTarget =
  | { kind: 'primitive'; parentId: string; index: number }
  | { kind: 'slot'; componentId: string; slotKey: string; index: number }

/** Move a node (any non-root) into a primitive child list or code-component slot. */
export function moveNodeTo(ast: BuilderAST, nodeId: string, target: MoveTarget): BuilderAST {
  if (ast.rootNode.id === nodeId) {
    throw new Error('moveNodeTo: cannot move root')
  }
  const moving = findNodeById(ast.rootNode, nodeId)
  if (!moving) {
    throw new Error(`moveNodeTo: node not found "${nodeId}"`)
  }

  const targetContainerId = target.kind === 'primitive' ? target.parentId : target.componentId
  if (nodeContainsId(moving, targetContainerId)) {
    throw new Error('moveNodeTo: cannot move node into its own descendant')
  }

  const ref = findChildParentRef(ast.rootNode, nodeId)
  if (!ref) {
    throw new Error('moveNodeTo: node has no parent')
  }

  const srcIndex = ref.index

  let insertIndex = target.index
  const sameList =
    (target.kind === 'primitive' && ref.tag === 'child' && target.parentId === ref.parent.id) ||
    (target.kind === 'slot' &&
      ref.tag === 'slot' &&
      target.componentId === ref.component.id &&
      target.slotKey === ref.slotKey)

  if (sameList && srcIndex === target.index) {
    return ast
  }

  if (sameList && srcIndex < target.index) {
    insertIndex = target.index - 1
  }

  const detached = structuredClone(moving)
  let next = cloneAst(ast)
  next = removeNodeById(next, nodeId)

  if (target.kind === 'primitive') {
    return insertChildById(next, target.parentId, insertIndex, detached)
  }
  return insertSlotChildById(next, target.componentId, target.slotKey, insertIndex, detached)
}

export type ContainerRef =
  | { kind: 'primitive'; parentId: string }
  | { kind: 'slot'; componentId: string; slotKey: string }

export function reorderInContainer(
  ast: BuilderAST,
  ref: ContainerRef,
  fromIndex: number,
  toIndex: number,
): BuilderAST {
  if (fromIndex === toIndex) {
    return ast
  }
  const next = cloneAst(ast)
  if (ref.kind === 'primitive') {
    const p = findNodeById(next.rootNode, ref.parentId)
    if (!p || p.kind !== 'primitive' || !p.children) {
      throw new Error('reorderInContainer: invalid primitive parent')
    }
    if (
      fromIndex < 0 ||
      fromIndex >= p.children.length ||
      toIndex < 0 ||
      toIndex >= p.children.length
    ) {
      throw new Error('reorderInContainer: index out of range')
    }
    p.children = arrayMove(p.children, fromIndex, toIndex)
    return next
  }
  const comp = findNodeById(next.rootNode, ref.componentId)
  if (!comp || comp.kind !== 'code-component') {
    throw new Error('reorderInContainer: invalid slot parent')
  }
  const list = [...(comp.slots?.[ref.slotKey] ?? [])]
  if (fromIndex < 0 || fromIndex >= list.length || toIndex < 0 || toIndex >= list.length) {
    throw new Error('reorderInContainer: slot index out of range')
  }
  const moved = arrayMove(list, fromIndex, toIndex)
  const slots = { ...(comp.slots ?? {}) }
  slots[ref.slotKey] = moved
  comp.slots = slots
  return next
}

function remapNodeTreeIds(node: Node): Node {
  const clone = structuredClone(node)
  const walk = (x: Node): void => {
    x.id = createNodeId()
    if (x.kind === 'primitive') {
      x.children?.forEach(walk)
    }
    if (x.kind === 'code-component') {
      for (const arr of Object.values(x.slots ?? {})) {
        arr.forEach(walk)
      }
    }
  }
  walk(clone)
  return clone
}

export function duplicateNodeById(ast: BuilderAST, nodeId: string): BuilderAST {
  if (ast.rootNode.id === nodeId) {
    throw new Error('duplicateNodeById: cannot duplicate root')
  }
  const node = findNodeById(ast.rootNode, nodeId)
  if (!node) {
    throw new Error(`duplicateNodeById: node not found "${nodeId}"`)
  }
  const ref = findChildParentRef(ast.rootNode, nodeId)
  if (!ref) {
    throw new Error('duplicateNodeById: node has no parent')
  }
  const copy = remapNodeTreeIds(node)
  if (ref.tag === 'child') {
    return insertChildById(ast, ref.parent.id, ref.index + 1, copy)
  }
  return insertSlotChildById(ast, ref.component.id, ref.slotKey, ref.index + 1, copy)
}

/** AST with a single root for Builder asset documents (subtree clone). */
export function extractSubtreeAst(ast: BuilderAST, nodeId: string): BuilderAST {
  const n = findNodeById(ast.rootNode, nodeId)
  if (!n) {
    throw new Error(`extractSubtreeAst: node not found "${nodeId}"`)
  }
  return {
    schemaVersion: ast.schemaVersion,
    rootNode: structuredClone(n),
  }
}

export function createAssetReferenceStub(slugRaw: string): Node {
  return {
    id: createNodeId(),
    kind: 'asset-reference',
    assetSlug: createSlug(slugRaw),
  }
}

/** Insert `newNode` as child at `pathToParent` + index `childIndex`. */
export function insertChild(
  ast: BuilderAST,
  pathToParent: NodePath,
  childIndex: number,
  newNode: Node,
): BuilderAST {
  const next = cloneAst(ast)
  const parent = getNodeAtPath(next.rootNode, pathToParent)
  if (!parent || parent.kind !== 'primitive') {
    throw new Error('insertChild: parent must be a primitive with children')
  }
  const children = [...(parent.children ?? [])]
  children.splice(childIndex, 0, newNode)
  parent.children = children
  return next
}

export function removeNode(ast: BuilderAST, path: NodePath): BuilderAST {
  const next = cloneAst(ast)
  if (path.length === 0) {
    throw new Error('removeNode: cannot remove root')
  }
  const parentPath = path.slice(0, -1)
  const idx = path[path.length - 1]
  const parent = getNodeAtPath(next.rootNode, parentPath)
  if (!parent || parent.kind !== 'primitive' || !parent.children) {
    throw new Error('removeNode: invalid path')
  }
  parent.children = parent.children.filter((_, i) => i !== idx)
  return next
}

export function moveNode(ast: BuilderAST, fromPath: NodePath, toPath: NodePath): BuilderAST {
  const node = getNodeAtPath(ast.rootNode, fromPath)
  if (!node) {
    throw new Error('moveNode: source missing')
  }
  const detached = structuredClone(node)
  const without = removeNode(ast, fromPath)
  const parentPath = toPath.slice(0, -1)
  const idx = toPath[toPath.length - 1]
  return insertChild(without, parentPath, idx, detached)
}

export function updatePrimitiveContent(
  ast: BuilderAST,
  path: NodePath,
  content: Record<string, unknown>,
): BuilderAST {
  const next = cloneAst(ast)
  const node = getNodeAtPath(next.rootNode, path)
  if (!node || node.kind !== 'primitive') {
    throw new Error('updatePrimitiveContent: not a primitive')
  }
  node.content = { ...(node.content ?? {}), ...content }
  return next
}

export function newTextPrimitive(text: string): Node {
  return {
    id: createNodeId(),
    kind: 'primitive',
    primitive: 'text',
    content: { text },
  }
}

function getNodeAtPath(root: Node, path: NodePath): Node | undefined {
  let cur: Node = root
  for (const idx of path) {
    if (cur.kind !== 'primitive' || !cur.children?.[idx]) {
      return undefined
    }
    cur = cur.children[idx]
  }
  return cur
}

/** Merge partial style groups; responsive maps (e.g. gap.base + gap.mobile) merge per key. */
export function mergeStyleProps(
  base: StyleProps | undefined,
  patch: Partial<StyleProps>,
): StyleProps {
  const out = { ...(base ?? {}) } as StyleProps
  for (const g of Object.keys(patch) as (keyof StyleProps)[]) {
    const p = patch[g]
    if (p === undefined) continue
    const existing = (out[g] ?? {}) as Record<string, unknown>
    const patchG = p as Record<string, unknown>
    const merged: Record<string, unknown> = { ...existing }
    for (const pk of Object.keys(patchG)) {
      const pv = patchG[pk]
      const ev = existing[pk]
      if (
        pv &&
        typeof pv === 'object' &&
        !Array.isArray(pv) &&
        ev &&
        typeof ev === 'object' &&
        !Array.isArray(ev)
      ) {
        merged[pk] = { ...(ev as object), ...(pv as object) }
      } else {
        merged[pk] = pv
      }
    }
    out[g] = merged as never
  }
  return out
}

export type ChildParentRef =
  | { tag: 'child'; parent: PrimitiveNode; index: number }
  | { tag: 'slot'; component: CodeComponentNode; slotKey: string; index: number }

/** Locate the immediate list that contains `targetId`, or null if not found / target is root. */
export function findChildParentRef(root: Node, targetId: string): ChildParentRef | null {
  if (root.id === targetId) {
    return null
  }
  if (root.kind === 'primitive' && root.children) {
    for (let i = 0; i < root.children.length; i++) {
      const ch = root.children[i]
      if (ch.id === targetId) {
        return { tag: 'child', parent: root, index: i }
      }
      const sub = findChildParentRef(ch, targetId)
      if (sub) {
        return sub
      }
    }
  }
  if (root.kind === 'code-component' && root.slots) {
    for (const [slotKey, arr] of Object.entries(root.slots)) {
      for (let i = 0; i < arr.length; i++) {
        const ch = arr[i]
        if (ch.id === targetId) {
          return { tag: 'slot', component: root, slotKey, index: i }
        }
        const sub = findChildParentRef(ch, targetId)
        if (sub) {
          return sub
        }
      }
    }
  }
  return null
}

export function findNodeById(root: Node, id: string): Node | undefined {
  if (root.id === id) {
    return root
  }
  if (root.kind === 'primitive' && root.children) {
    for (const ch of root.children) {
      const n = findNodeById(ch, id)
      if (n) {
        return n
      }
    }
  }
  if (root.kind === 'code-component' && root.slots) {
    for (const arr of Object.values(root.slots)) {
      for (const ch of arr) {
        const n = findNodeById(ch, id)
        if (n) {
          return n
        }
      }
    }
  }
  return undefined
}

export function removeNodeById(ast: BuilderAST, targetId: string): BuilderAST {
  if (ast.rootNode.id === targetId) {
    throw new Error('removeNodeById: cannot remove root')
  }
  const next = cloneAst(ast)
  const ref = findChildParentRef(next.rootNode, targetId)
  if (!ref) {
    throw new Error(`removeNodeById: node not found "${targetId}"`)
  }
  if (ref.tag === 'child') {
    ref.parent.children = (ref.parent.children ?? []).filter((_, i) => i !== ref.index)
  } else {
    const list = [...(ref.component.slots?.[ref.slotKey] ?? [])]
    list.splice(ref.index, 1)
    ref.component.slots = { ...ref.component.slots, [ref.slotKey]: list }
  }
  return next
}

export function insertChildById(
  ast: BuilderAST,
  parentId: string,
  childIndex: number,
  newNode: Node,
): BuilderAST {
  const next = cloneAst(ast)
  const parent = findNodeById(next.rootNode, parentId)
  if (!parent || parent.kind !== 'primitive') {
    throw new Error('insertChildById: parent must be a primitive')
  }
  const children = [...(parent.children ?? [])]
  children.splice(childIndex, 0, newNode)
  parent.children = children
  return next
}

export type InsertTarget =
  | { kind: 'primitive'; parentId: string; index: number }
  | { kind: 'slot'; componentId: string; slotKey: string; index: number }

/** Where a new node should go when using "append" relative to the current selection. */
export function resolveAppendTarget(ast: BuilderAST, selectedId: string): InsertTarget | null {
  const root = ast.rootNode
  if (selectedId === root.id) {
    if (root.kind === 'primitive' && root.children !== undefined) {
      return { kind: 'primitive', parentId: root.id, index: root.children.length }
    }
    return null
  }
  const node = findNodeById(root, selectedId)
  if (node?.kind === 'primitive' && node.children !== undefined) {
    return { kind: 'primitive', parentId: node.id, index: node.children.length }
  }
  const ref = findChildParentRef(root, selectedId)
  if (!ref) {
    return null
  }
  if (ref.tag === 'child') {
    return { kind: 'primitive', parentId: ref.parent.id, index: ref.index + 1 }
  }
  return { kind: 'slot', componentId: ref.component.id, slotKey: ref.slotKey, index: ref.index + 1 }
}

export function insertRelativeToSelection(
  ast: BuilderAST,
  selectedId: string,
  newNode: Node,
): BuilderAST {
  const target = resolveAppendTarget(ast, selectedId)
  if (!target) {
    throw new Error('insertRelativeToSelection: no valid target for this selection')
  }
  return insertAtMoveTarget(ast, newNode, target)
}

export function insertAtMoveTarget(ast: BuilderAST, newNode: Node, target: MoveTarget): BuilderAST {
  if (target.kind === 'primitive') {
    return insertChildById(ast, target.parentId, target.index, newNode)
  }
  return insertSlotChildById(ast, target.componentId, target.slotKey, target.index, newNode)
}

export function insertSlotAppend(
  ast: BuilderAST,
  componentId: string,
  slotKey: string,
  newNode: Node,
): BuilderAST {
  const comp = findNodeById(ast.rootNode, componentId)
  if (!comp || comp.kind !== 'code-component') {
    throw new Error('insertSlotAppend: not a code component')
  }
  const n = comp.slots?.[slotKey]?.length ?? 0
  return insertSlotChildById(ast, componentId, slotKey, n, newNode)
}

export function insertSlotChildById(
  ast: BuilderAST,
  componentId: string,
  slotKey: string,
  childIndex: number,
  newNode: Node,
): BuilderAST {
  const next = cloneAst(ast)
  const node = findNodeById(next.rootNode, componentId)
  if (!node || node.kind !== 'code-component') {
    throw new Error('insertSlotChildById: target must be a code component')
  }
  const slots = { ...(node.slots ?? {}) }
  const list = [...(slots[slotKey] ?? [])]
  list.splice(childIndex, 0, newNode as PrimitiveNode | CodeComponentNode)
  slots[slotKey] = list
  node.slots = slots
  return next
}

export function updatePrimitiveContentById(
  ast: BuilderAST,
  id: string,
  content: Record<string, unknown>,
): BuilderAST {
  const next = cloneAst(ast)
  const node = findNodeById(next.rootNode, id)
  if (!node || node.kind !== 'primitive') {
    throw new Error('updatePrimitiveContentById: not a primitive')
  }
  node.content = { ...(node.content ?? {}), ...content }
  return next
}

export function updatePrimitiveStyleById(
  ast: BuilderAST,
  id: string,
  stylePatch: Partial<StyleProps>,
): BuilderAST {
  const next = cloneAst(ast)
  const node = findNodeById(next.rootNode, id)
  if (!node || node.kind !== 'primitive') {
    throw new Error('updatePrimitiveStyleById: not a primitive')
  }
  node.style = mergeStyleProps(node.style, stylePatch)
  return next
}

export function updateCodeComponentPropsById(
  ast: BuilderAST,
  id: string,
  props: Record<string, unknown>,
): BuilderAST {
  const next = cloneAst(ast)
  const node = findNodeById(next.rootNode, id)
  if (!node || node.kind !== 'code-component') {
    throw new Error('updateCodeComponentPropsById: not a code component')
  }
  node.props = { ...node.props, ...props }
  return next
}

export function updateCodeComponentStyleRegionById(
  ast: BuilderAST,
  id: string,
  regionKey: string,
  stylePatch: Partial<StyleProps>,
): BuilderAST {
  const next = cloneAst(ast)
  const node = findNodeById(next.rootNode, id)
  if (!node || node.kind !== 'code-component') {
    throw new Error('updateCodeComponentStyleRegionById: not a code component')
  }
  const regions = { ...(node.styleRegions ?? {}) }
  const cur = regions[regionKey] ?? {}
  regions[regionKey] = mergeStyleProps(cur, stylePatch)
  node.styleRegions = regions
  return next
}

/** New primitive node from registry defaults (children `[]` when allowed). */
export function createPrimitiveStub(primitiveKey: string): Node {
  const def = getPrimitive(primitiveKey)
  if (!def) {
    throw new Error(`createPrimitiveStub: unknown primitive "${primitiveKey}"`)
  }
  const children = def.allowedChildren === 'none' ? undefined : []
  return {
    id: createNodeId(),
    kind: 'primitive',
    primitive: primitiveKey,
    content: def.defaultContent ? { ...def.defaultContent } : undefined,
    children,
  }
}

/** New code component node with empty slots from definition. */
export function createCodeComponentStub(componentKey: string): Node {
  const def = getComponent(componentKey)
  if (!def) {
    throw new Error(`createCodeComponentStub: unknown component "${componentKey}"`)
  }
  const props: Record<string, unknown> = {
    ...((def.defaultProps ?? {}) as Record<string, unknown>),
  }
  for (const f of def.propsSchema) {
    if (f.type === 'string' && props[f.key] === undefined && f.defaultValue !== undefined) {
      props[f.key] = f.defaultValue
    }
    if (f.type === 'number' && props[f.key] === undefined && f.defaultValue !== undefined) {
      props[f.key] = f.defaultValue
    }
    if (f.type === 'boolean' && props[f.key] === undefined && f.defaultValue !== undefined) {
      props[f.key] = f.defaultValue
    }
    if (f.type === 'boolean' && props[f.key] === undefined && f.defaultValue === undefined) {
      props[f.key] = false
    }
    if (f.type === 'enum' && props[f.key] === undefined && f.defaultValue !== undefined) {
      props[f.key] = f.defaultValue
    }
  }
  const slots: NonNullable<CodeComponentNode['slots']> = {}
  if (def.slots) {
    for (const s of def.slots) {
      slots[s.key] = []
    }
  }
  return {
    id: createNodeId(),
    kind: 'code-component',
    componentKey,
    props,
    slots: def.slots?.length ? slots : undefined,
  }
}
