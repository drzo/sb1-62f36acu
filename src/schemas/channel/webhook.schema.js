import { z } from 'zod';

export const ChannelWebhookSchema = z.object({
  id: z.string().uuid().optional(),
  channel_id: z.string().uuid(),
  event_type: z.enum([
    'order.created',
    'order.updated',
    'product.updated',
    'inventory.updated'
  ]),
  url: z.string().url(),
  headers: z.record(z.string()),
  secret: z.string(),
  status: z.enum(['active', 'inactive']),
  created_at: z.string().datetime().optional()
});