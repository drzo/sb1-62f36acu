import { z } from 'zod';
import { CustomerSchema } from '../schemas/customer.schema.js';

export function validateCustomer(req, res, next) {
  try {
    CustomerSchema.parse(req.body);
    next();
  } catch (error) {
    res.status(400).json({ error: error.errors });
  }
}