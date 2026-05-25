import { z } from 'zod';

export const AddressSchema = z.object({
  type: z.enum(['billing', 'shipping']),
  street: z.string().min(1),
  city: z.string().min(1),
  state: z.string().min(1),
  postal_code: z.string().min(1),
  country: z.string().min(1),
  default: z.boolean().optional()
});

export const OrderItemSchema = z.object({
  id: z.string().uuid(),
  product_id: z.string().uuid(),
  sku: z.string().min(1),
  quantity: z.number().int().positive(),
  price: z.number().positive(),
  tax: z.number().min(0)
});

export const OrderSchema = z.object({
  id: z.string().uuid(),
  customer_id: z.string().uuid(),
  channel_id: z.string().uuid(),
  status: z.enum(['pending', 'processing', 'completed', 'cancelled']),
  items: z.array(OrderItemSchema),
  billing_address: AddressSchema,
  shipping_address: AddressSchema,
  total: z.number().positive(),
  tax: z.number().min(0),
  shipping_cost: z.number().min(0),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime()
});