import type { BuilderAST } from '@repo/composition-domain'
import { useCallback, useState } from 'react'

const MAX_STACK = 100

export function useUndoRedo(initial: BuilderAST) {
  const [past, setPast] = useState<BuilderAST[]>([])
  const [present, setPresent] = useState<BuilderAST>(initial)
  const [future, setFuture] = useState<BuilderAST[]>([])

  const pushPresent = useCallback(
    (next: BuilderAST) => {
      setPast((p) => [...p.slice(-MAX_STACK + 1), structuredClone(present)])
      setPresent(next)
      setFuture([])
    },
    [present],
  )

  const undo = useCallback(() => {
    setPast((p) => {
      if (p.length === 0) {
        return p
      }
      const prev = p[p.length - 1]
      setFuture((f) => [structuredClone(present), ...f])
      setPresent(prev)
      return p.slice(0, -1)
    })
  }, [present])

  const redo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) {
        return f
      }
      const n = f[0]
      setPast((p) => [...p, structuredClone(present)])
      setPresent(n)
      return f.slice(1)
    })
  }, [present])

  return { present, pushPresent, undo, redo, canUndo: past.length > 0, canRedo: future.length > 0 }
}
