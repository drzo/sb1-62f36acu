import { z } from 'zod';

export const ChannelUserSchema = z.object({
  id: z.string().uuid().optional(),
  channel_id: z.string().uuid(),
  user_id: z.string().uuid(),
  role: z.enum(['admin', 'editor', 'viewer']),
  permissions: z.array(
    z.enum(['manage_products', 'manage_orders', 'manage_settings', 'view_reports'])
  ),
  created_at: z.string().datetime().optional(),
  updated_at: z.string().datetime().optional()
});