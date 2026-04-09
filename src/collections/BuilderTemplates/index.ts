import type { CollectionConfig } from 'payload'
import { authenticated } from '@/access/authenticated'
import { can } from '@/features/auth/roles'

export const BuilderTemplates: CollectionConfig = {
  slug: 'builder-templates',
  labels: { singular: 'Builder template', plural: 'Builder templates' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug', 'type', 'updatedAt'],
    components: {
      beforeList: [
        '@/features/builder/admin/CreatePageFromTemplatePanel#CreatePageFromTemplatePanel',
      ],
    },
  },
  access: {
    read: authenticated,
    create: ({ req }) => can.editComposition(req.user?.role as string | undefined),
    update: ({ req }) => can.editComposition(req.user?.role as string | undefined),
    delete: ({ req }) => can.editRegistry(req.user?.role as string | undefined),
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
    },
    {
      name: 'type',
      type: 'select',
      required: true,
      options: [
        { label: 'Page', value: 'page' },
        { label: 'Section', value: 'section' },
      ],
    },
    {
      name: 'ast',
      type: 'json',
      required: true,
    },
  ],
  timestamps: true,
}
