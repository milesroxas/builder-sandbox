import type { CollectionConfig } from 'payload'
import { authenticated } from '@/access/authenticated'
import { can } from '@/features/auth/roles'

export const BuilderAssets: CollectionConfig = {
  slug: 'builder-assets',
  labels: { singular: 'Builder asset', plural: 'Builder assets' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug', 'category', 'updatedAt'],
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
      name: 'category',
      type: 'text',
    },
    {
      name: 'ast',
      type: 'json',
      required: true,
    },
    {
      name: 'exposedBindings',
      type: 'json',
    },
  ],
  timestamps: true,
}
