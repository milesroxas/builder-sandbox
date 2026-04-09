import type { CollectionConfig } from 'payload'
import { authenticated } from '@/access/authenticated'

export const DomainEvents: CollectionConfig = {
  slug: 'domain-events',
  labels: { singular: 'Domain event', plural: 'Domain events' },
  admin: {
    useAsTitle: 'eventType',
    defaultColumns: ['eventType', 'createdAt'],
  },
  access: {
    read: authenticated,
    create: () => false,
    update: () => false,
    delete: authenticated,
  },
  fields: [
    {
      name: 'eventType',
      type: 'text',
      required: true,
      index: true,
    },
    {
      name: 'eventData',
      type: 'json',
      required: true,
    },
  ],
  timestamps: true,
}
