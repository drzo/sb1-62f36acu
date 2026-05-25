import { z } from 'zod';
import { OrderSchema } from '../schemas/order.schema.js';

export function validateOrder(req, res, next) {
  try {
    OrderSchema.parse(req.body);
    next();
  } catch (error) {
    res.status(400).json({ error: error.errors });
  }
}