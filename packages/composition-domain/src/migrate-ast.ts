import { CURRENT_SCHEMA_VERSION } from './schema-version'
import type { BuilderAST } from './schemas'

/**
 * Monotonic migrations only. Extend the switch when `CURRENT_SCHEMA_VERSION` increases.
 */
export function migrateAST(ast: BuilderAST, fromVersion: number, toVersion: number): BuilderAST {
  if (fromVersion > toVersion) {
    throw new RangeError(`Cannot downgrade AST from ${fromVersion} to ${toVersion}`)
  }
  if (toVersion > CURRENT_SCHEMA_VERSION) {
    throw new RangeError(`Target schema ${toVersion} exceeds runtime ${CURRENT_SCHEMA_VERSION}`)
  }

  let current: BuilderAST = { ...ast }
  for (let v = fromVersion; v < toVersion; v++) {
    current = applyMigrationStep(current, v)
  }
  return current
}

function applyMigrationStep(ast: BuilderAST, fromVersion: number): BuilderAST {
  const to = fromVersion + 1

  if (fromVersion === 0 && to === 1) {
    return { ...ast, schemaVersion: 1 }
  }

  if (fromVersion === 1 && to === 2 && CURRENT_SCHEMA_VERSION >= 2) {
    return { ...ast, schemaVersion: 2 }
  }

  throw new RangeError(`No migration defined from schema ${fromVersion} to ${to}`)
}

/**
 * Align stored AST to `CURRENT_SCHEMA_VERSION` when the document lags behind.
 */
export function ensureCurrentSchemaVersion(ast: BuilderAST): BuilderAST {
  if (ast.schemaVersion === CURRENT_SCHEMA_VERSION) {
    return ast
  }
  if (ast.schemaVersion > CURRENT_SCHEMA_VERSION) {
    throw new RangeError(
      `AST schemaVersion ${ast.schemaVersion} is newer than runtime ${CURRENT_SCHEMA_VERSION}`,
    )
  }
  return migrateAST(ast, ast.schemaVersion, CURRENT_SCHEMA_VERSION)
}
