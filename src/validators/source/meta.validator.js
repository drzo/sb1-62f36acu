import { z } from 'zod';
import { SourceMetaSchema } from '../../schemas/source/meta.schema.js';

export function validateSourceMeta(req, res, next) {
  try {
    SourceMetaSchema.parse(req.body);
    next();
  } catch (error) {
    res.status(400).json({ error: error.errors });
  }
}