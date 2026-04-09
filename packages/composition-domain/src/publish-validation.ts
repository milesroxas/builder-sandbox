import type { ValidationError } from './errors'
import type { Result } from './result'
import { err, ok } from './result'
import type { BuilderAST } from './schemas'
import { validateAST } from './validate-ast'

export type SEOFields = {
  title?: string
  description?: string
  ogImage?: string | number | null
  noIndex?: boolean
}

export type PublishValidationInput = {
  ast: unknown
  seo?: SEOFields
  requireSeoTitle?: boolean
  requireSeoDescription?: boolean
  componentRegistry: ReadonlyMap<string, unknown>
  primitiveRegistry: ReadonlyMap<string, unknown>
  mediaIdsInAst?: ReadonlySet<string>
  existingMediaIds?: ReadonlySet<string>
}

/**
 * Pure publish gate: SEO requirements, AST validity, optional media existence.
 */
export function validatePublish(
  input: PublishValidationInput,
): Result<BuilderAST, ValidationError[]> {
  const errors: ValidationError[] = []

  if (input.requireSeoTitle && !input.seo?.title?.trim()) {
    errors.push({
      path: 'seo.title',
      code: 'MISSING_REQUIRED_PROP',
      message: 'SEO title is required before publish',
    })
  }

  if (input.requireSeoDescription && !input.seo?.description?.trim()) {
    errors.push({
      path: 'seo.description',
      code: 'MISSING_REQUIRED_PROP',
      message: 'SEO description is required before publish',
    })
  }

  const astResult = validateAST(input.ast, input.componentRegistry, input.primitiveRegistry)
  if (!astResult.ok) {
    errors.push(...astResult.error)
  }

  if (input.mediaIdsInAst && input.existingMediaIds) {
    for (const id of input.mediaIdsInAst) {
      if (!input.existingMediaIds.has(id)) {
        errors.push({
          path: `media:${id}`,
          code: 'BROKEN_MEDIA_REFERENCE',
          message: `Media id "${id}" does not exist`,
        })
      }
    }
  }

  if (errors.length > 0) {
    return err(errors)
  }

  if (!astResult.ok) {
    return err(astResult.error)
  }

  return ok(astResult.value)
}
