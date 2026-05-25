import { z } from 'zod';

export const ChannelOrderSchema = z.object({
  id: z.string().uuid().optional(),
  channel_id: z.string().uuid(),
  external_id: z.string(),
  order_data: z.record(z.any()),
  status: z.enum(['pending', 'processing', 'completed', 'cancelled']),
  created_at: z.string().datetime().optional(),
  updated_at: z.string().datetime().optional()
});