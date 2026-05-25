import { z } from 'zod';
import { ChannelCustomerSchema } from '../../schemas/channel/customer.schema.js';

export function validateChannelCustomer(req, res, next) {
  try {
    ChannelCustomerSchema.parse(req.body);
    next();
  } catch (error) {
    res.status(400).json({ error: error.errors });
  }
}