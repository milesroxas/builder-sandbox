import type { DomainEvent } from '@repo/composition-domain'
import type { PayloadRequest } from 'payload'

export async function emitDomainEvent(req: PayloadRequest, event: DomainEvent): Promise<void> {
  await req.payload.create({
    collection: 'domain-events',
    data: {
      eventType: event.type,
      eventData: event as unknown as Record<string, unknown>,
    },
    req,
    overrideAccess: true,
  })
}
