import {
  getComponentRegistry,
  getPrimitiveRegistry,
  registerAllPrimitives,
} from '@repo/component-registry'
import './register-code-components'

let registered = false

/** Register primitives and code components once per server/process. */
export function ensureBuilderRegistry(): void {
  if (registered) {
    return
  }
  registerAllPrimitives()
  registered = true
}

export function getRendererRegistries() {
  ensureBuilderRegistry()
  return {
    componentRegistry: getComponentRegistry(),
    primitiveRegistry: getPrimitiveRegistry(),
  }
}
