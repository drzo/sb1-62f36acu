import { z } from 'zod';
import { ProductSchema } from '../schemas/product.schema.js';

export function validateProduct(req, res, next) {
  try {
    ProductSchema.parse(req.body);
    next();
  } catch (error) {
    res.status(400).json({ error: error.errors });
  }
}