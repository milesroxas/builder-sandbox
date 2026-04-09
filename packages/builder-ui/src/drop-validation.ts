import { getComponent, getPrimitive } from '@repo/component-registry'
import type { BuilderAST, Node } from '@repo/composition-domain'
import type { MoveTarget } from './ast-mutations'
import { findNodeById, nodeContainsId } from './ast-mutations'

export function canPlaceChildInPrimitive(parentPrimitiveKey: string, child: Node): boolean {
  const def = getPrimitive(parentPrimitiveKey)
  if (!def) {
    return false
  }
  const ac = def.allowedChildren
  if (ac === 'none') {
    return false
  }
  if (ac === 'any') {
    return true
  }
  if (child.kind === 'primitive') {
    return ac.includes(child.primitive)
  }
  return false
}

export function canPlaceChildInSlot(componentKey: string, slotKey: string, child: Node): boolean {
  if (child.kind === 'asset-reference') {
    return false
  }
  const comp = getComponent(componentKey)
  const slot = comp?.slots?.find((s) => s.key === slotKey)
  if (!slot) {
    return false
  }
  if (!slot.allowedChildKinds.includes(child.kind)) {
    return false
  }
  if (child.kind === 'primitive' && slot.allowedPrimitives?.length) {
    return slot.allowedPrimitives.includes(child.primitive)
  }
  if (child.kind === 'code-component' && slot.allowedComponents?.length) {
    return slot.allowedComponents.includes(child.componentKey)
  }
  return true
}

export function validatePlacement(ast: BuilderAST, child: Node, target: MoveTarget): boolean {
  if (target.kind === 'primitive') {
    const p = findNodeById(ast.rootNode, target.parentId)
    if (!p || p.kind !== 'primitive') {
      return false
    }
    return canPlaceChildInPrimitive(p.primitive, child)
  }
  const comp = findNodeById(ast.rootNode, target.componentId)
  if (!comp || comp.kind !== 'code-component') {
    return false
  }
  return canPlaceChildInSlot(comp.componentKey, target.slotKey, child)
}

export function canMoveNodeTo(ast: BuilderAST, nodeId: string, target: MoveTarget): boolean {
  const moving = findNodeById(ast.rootNode, nodeId)
  if (!moving) {
    return false
  }
  const containerId = target.kind === 'primitive' ? target.parentId : target.componentId
  if (nodeContainsId(moving, containerId)) {
    return false
  }
  return validatePlacement(ast, moving, target)
}
