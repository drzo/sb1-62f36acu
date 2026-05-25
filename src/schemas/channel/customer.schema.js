import { z } from 'zod';

export const ChannelCustomerSchema = z.object({
  id: z.string().uuid().optional(),
  channel_id: z.string().uuid(),
  external_id: z.string(),
  customer_data: z.record(z.any()),
  sync_status: z.enum(['pending', 'synced', 'error']),
  created_at: z.string().datetime().optional(),
  updated_at: z.string().datetime().optional()
});