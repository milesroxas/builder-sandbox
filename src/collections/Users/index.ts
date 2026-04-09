import type { CollectionConfig } from 'payload'

import { authenticated } from '../../access/authenticated'

export const Users: CollectionConfig = {
  slug: 'users',
  access: {
    admin: authenticated,
    create: authenticated,
    delete: authenticated,
    read: authenticated,
    update: authenticated,
  },
  admin: {
    defaultColumns: ['name', 'email'],
    useAsTitle: 'name',
  },
  auth: true,
  fields: [
    {
      name: 'name',
      type: 'text',
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'developer',
      options: [
        { label: 'Content', value: 'content' },
        { label: 'Designer', value: 'designer' },
        { label: 'Developer', value: 'developer' },
        { label: 'Admin', value: 'admin' },
      ],
    },
  ],
  timestamps: true,
}
