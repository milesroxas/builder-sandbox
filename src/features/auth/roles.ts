export const ROLES = ['content', 'designer', 'developer', 'admin'] as const
export type Role = (typeof ROLES)[number]

export const can = {
  editComposition: (role: string | undefined): boolean =>
    role === 'designer' || role === 'developer' || role === 'admin',

  editTokens: (role: string | undefined): boolean =>
    role === 'designer' || role === 'developer' || role === 'admin',

  editRawTokenScale: (role: string | undefined): boolean =>
    role === 'developer' || role === 'admin',

  editRegistry: (role: string | undefined): boolean => role === 'developer' || role === 'admin',

  submitForReview: (role: string | undefined): boolean =>
    role === 'designer' || role === 'developer' || role === 'admin',

  approveAndPublish: (role: string | undefined): boolean =>
    role === 'developer' || role === 'admin',

  publishContentOnly: (role: string | undefined): boolean =>
    role !== undefined && ROLES.includes(role as Role),

  editContentFields: (role: string | undefined): boolean =>
    role !== undefined && ROLES.includes(role as Role),
} as const
