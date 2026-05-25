import { z } from 'zod';
import { SourceOrderSchema } from '../../schemas/source/order.schema.js';

export function validateSourceOrder(req, res, next) {
  try {
    SourceOrderSchema.parse(req.body);
    next();
  } catch (error) {
    res.status(400).json({ error: error.errors });
  }
}