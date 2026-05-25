import { z } from 'zod';
import { ChannelUserSchema } from '../../schemas/channel/user.schema.js';

export function validateChannelUser(req, res, next) {
  try {
    ChannelUserSchema.parse(req.body);
    next();
  } catch (error) {
    res.status(400).json({ error: error.errors });
  }
}