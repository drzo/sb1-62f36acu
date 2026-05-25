import { z } from 'zod';
import { SourceCustomerSchema } from '../../schemas/source/customer.schema.js';

export function validateSourceCustomer(req, res, next) {
  try {
    SourceCustomerSchema.parse(req.body);
    next();
  } catch (error) {
    res.status(400).json({ error: error.errors });
  }
}