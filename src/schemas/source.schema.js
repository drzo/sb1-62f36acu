import { z } from 'zod';

export const SourceSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  type: z.enum(['erp', 'marketplace', 'custom']),
  status: z.enum(['active', 'inactive']),
  config: z.record(z.any()),
  credentials: z.record(z.any()),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime()
});

export const SourceProductSchema = z.object({
  id: z.string().uuid(),
  source_id: z.string().uuid(),
  external_id: z.string(),
  sync_status: z.enum(['pending', 'synced', 'error']),
  sync_data: z.record(z.any()),
  product: z.lazy(() => import('./product.schema.js').then(m => m.ProductSchema))
});