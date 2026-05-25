import { z } from 'zod';

export const ProductImageSchema = z.object({
  id: z.string().uuid(),
  url: z.string().url(),
  position: z.number().int().min(0),
  alt: z.string().optional()
});

export const ProductVariantSchema = z.object({
  id: z.string().uuid(),
  sku: z.string().min(1),
  title: z.string().min(1),
  price: z.number().positive(),
  quantity: z.number().int().min(0),
  attributes: z.record(z.any())
});

export const ProductSchema = z.object({
  id: z.string().uuid(),
  sku: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional(),
  price: z.number().positive(),
  quantity: z.number().int().min(0),
  status: z.enum(['active', 'inactive']),
  variants: z.array(ProductVariantSchema).optional(),
  images: z.array(ProductImageSchema).optional(),
  metadata: z.record(z.any()).optional(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime()
});