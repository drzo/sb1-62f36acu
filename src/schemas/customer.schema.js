import { z } from 'zod';
import { AddressSchema } from './order.schema.js';

export const CustomerSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  first_name: z.string().min(1),
  last_name: z.string().min(1),
  phone: z.string().optional(),
  addresses: z.array(AddressSchema).optional(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime()
});