import { z } from 'zod';

export const WebhookSchema = z.object({
  id: z.string().uuid(),
  url: z.string().url(),
  events: z.array(z.enum([
    'product.created',
    'product.updated',
    'order.created',
    'order.updated',
    'inventory.updated'
  ])),
  status: z.enum(['active', 'inactive']),
  secret: z.string(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime()
});

export const WebhookDeliverySchema = z.object({
  id: z.string().uuid(),
  webhook_id: z.string().uuid(),
  event: z.string(),
  payload: z.record(z.any()),
  response: z.object({
    status_code: z.number(),
    headers: z.record(z.string()),
    body: z.string()
  }),
  status: z.enum(['success', 'failed']),
  created_at: z.string().datetime()
});