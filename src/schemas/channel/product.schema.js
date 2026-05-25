import { z } from 'zod';

export const ChannelProductSchema = z.object({
  id: z.string().uuid().optional(),
  channel_id: z.string().uuid(),
  source_product_id: z.string().uuid(),
  status: z.enum(['pending', 'synced', 'error']),
  external_id: z.string(),
  sync_data: z.record(z.any())
});