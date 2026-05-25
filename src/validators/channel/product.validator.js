import { z } from 'zod';
import { ChannelProductSchema } from '../../schemas/channel/product.schema.js';

export function validateChannelProduct(req, res, next) {
  try {
    ChannelProductSchema.parse(req.body);
    next();
  } catch (error) {
    res.status(400).json({ error: error.errors });
  }
}