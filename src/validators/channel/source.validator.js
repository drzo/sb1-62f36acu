import { z } from 'zod';
import { ChannelSourceSchema } from '../../schemas/channel/source.schema.js';

export function validateChannelSource(req, res, next) {
  try {
    ChannelSourceSchema.parse(req.body);
    next();
  } catch (error) {
    res.status(400).json({ error: error.errors });
  }
}