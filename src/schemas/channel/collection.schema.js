import { z } from 'zod';
import { ProductSchema } from '../product.schema.js';

export const ChannelCollectionSchema = z.object({
  id: z.string().uuid().optional(),
  channel_id: z.string().uuid(),
  title: z.string().min(1),
  description: z.string().optional(),
  handle: z.string().min(1),
  published: z.boolean(),
  sort_order: z.enum(['manual', 'alpha-asc', 'alpha-desc', 'price-asc', 'price-desc']),
  products: z.array(ProductSchema).optional(),
  created_at: z.string().datetime().optional(),
  updated_at: z.string().datetime().optional()
});

export const ChannelCollectSchema = z.object({
  id: z.string().uuid().optional(),
  collection_id: z.string().uuid(),
  product_id: z.string().uuid(),
  position: z.number().int().min(0),
  created_at: z.string().datetime().optional()
});