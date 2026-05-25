import { z } from 'zod';

export const ChannelSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  type: z.enum(['shopify', 'magento', 'woocommerce', 'custom']),
  status: z.enum(['active', 'inactive']),
  config: z.record(z.any()),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime()
});

export const ChannelProductSchema = z.object({
  id: z.string().uuid(),
  channel_id: z.string().uuid(),
  source_product_id: z.string().uuid(),
  status: z.enum(['pending', 'synced', 'error']),
  external_id: z.string(),
  sync_data: z.record(z.any())
});