import { asUserId } from '@repo/composition-domain'
import type { GlobalConfig } from 'payload'
import { can } from '@/features/auth/roles'
import { emitDomainEvent } from '@/features/builder/emit-domain-event'

export const DesignTokens: GlobalConfig = {
  slug: 'design-tokens',
  label: 'Design Tokens',
  access: {
    read: () => true,
    update: ({ req }) => can.editTokens(req.user?.role as string | undefined),
  },
  fields: [
    {
      name: 'colors',
      type: 'array',
      fields: [
        { name: 'key', type: 'text', required: true },
        { name: 'value', type: 'text', required: true },
      ],
    },
    {
      name: 'spacing',
      type: 'array',
      fields: [
        { name: 'key', type: 'text', required: true },
        { name: 'value', type: 'text', required: true },
      ],
    },
    {
      name: 'radius',
      type: 'array',
      fields: [
        { name: 'key', type: 'text', required: true },
        { name: 'value', type: 'text', required: true },
      ],
    },
    {
      name: 'shadows',
      type: 'array',
      fields: [
        { name: 'key', type: 'text', required: true },
        { name: 'value', type: 'text', required: true },
      ],
    },
    {
      name: 'typography',
      type: 'array',
      fields: [
        { name: 'key', type: 'text', required: true },
        { name: 'fontFamily', type: 'text', required: true },
        { name: 'fontSize', type: 'text', required: true },
        { name: 'lineHeight', type: 'text', required: true },
        { name: 'fontWeight', type: 'text', required: true },
        { name: 'tracking', type: 'text' },
      ],
    },
  ],
  hooks: {
    afterChange: [
      async ({ doc, req }) => {
        await emitDomainEvent(req, {
          type: 'TokensUpdated',
          changedKeys: Object.keys(doc as Record<string, unknown>),
          updatedBy: req.user?.id != null ? asUserId(req.user.id) : undefined,
          timestamp: new Date().toISOString(),
        })
      },
    ],
  },
}
