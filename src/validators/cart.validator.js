import { z } from 'zod';

const CartItemSchema = z.object({
  product_id: z.string().uuid(),
  quantity: z.number().int().positive(),
  price: z.number().optional()
});

const CartSchema = z.object({
  items: z.array(CartItemSchema).optional(),
  total: z.number().optional()
});

export function validateCart(req, res, next) {
  try {
    CartSchema.parse(req.body);
    next();
  } catch (error) {
    res.status(400).json({ error: error.errors });
  }
}

export function validateCartItem(req, res, next) {
  try {
    CartItemSchema.parse(req.body);
    next();
  } catch (error) {
    res.status(400).json({ error: error.errors });
  }
}