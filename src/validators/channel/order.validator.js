import { z } from 'zod';
import { ChannelOrderSchema } from '../../schemas/channel/order.schema.js';

export function validateChannelOrder(req, res, next) {
  try {
    ChannelOrderSchema.parse(req.body);
    next();
  } catch (error) {
    res.status(400).json({ error: error.errors });
  }
}